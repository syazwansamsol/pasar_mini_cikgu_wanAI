import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FLOOR_SLOTS } from './game/catalog';
import { soundFX } from './game/audio';
import {
  claimDailyBonus,
  claimMissionReward,
  clearSavedGame,
  completeCustomerCheckout,
  countUnclaimedCompletedMissions,
  createInitialState,
  finishBusinessDay,
  loadGameState,
  petShopCat,
  pickItemsFromShelvesForCustomer,
  placeShelf,
  placeWholesaleOrder,
  purchaseLicense,
  removeShelf,
  restockFromStockroom,
  saveGameState,
  scanCustomerItem,
  spawnCustomer,
  startBusinessDay,
  startNextDay,
  updateProductRetailPrice,
} from './game/engine';
import type { GameState, ShelfTypeId } from './game/types';
import { ShopScene } from './three/ShopScene';
import { TitleOverlay } from './components/TitleOverlay';
import { HudOverlay } from './components/HudOverlay';
import { CatSetupModal } from './components/CatSetupModal';
import { WholesalerModal } from './components/WholesalerModal';
import { EditModeOverlay } from './components/EditModeOverlay';
import { TillOverlay } from './components/TillOverlay';
import { NotebookModal } from './components/NotebookModal';
import {
  DailyBonusModal,
  DaySummaryModal,
  PauseModal,
} from './components/StatusModals';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [gameState, setGameState] = useState<GameState>(() => loadGameState(autostart));
  const [selectedShelfType, setSelectedShelfType] = useState<ShelfTypeId>('wooden_shelf');
  const [selectedPlacedShelfId, setSelectedPlacedShelfId] = useState<string | null>(null);
  const [notebookTab, setNotebookTab] = useState<'missions' | 'prices' | 'cat'>('missions');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [particleBurstNonce, setParticleBurstNonce] = useState({
    count: 0,
    x: 0,
    y: 1,
    z: 0,
    color: '#FFE07D',
  });

  const toastTimerRef = useRef<number | null>(null);
  const spawnCooldownRef = useRef<number>(1.4);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const triggerBurst = useCallback((x: number, y: number, z: number, color: string) => {
    setParticleBurstNonce((prev) => ({ count: prev.count + 1, x, y, z, color }));
  }, []);

  // Sync audio mute & body[data-state]
  useEffect(() => {
    soundFX.muted = gameState.muted;
  }, [gameState.muted]);

  useEffect(() => {
    const bodyState =
      gameState.dayPhase === 'summary' && gameState.phase === 'playing'
        ? 'gameover'
        : gameState.phase;
    document.body.dataset.state = bodyState;
  }, [gameState.phase, gameState.dayPhase]);

  // Persist durable progress changes (throttled away from transient customer steps)
  useEffect(() => {
    if (autostart) return;
    saveGameState(gameState);
  }, [
    autostart,
    gameState.cash,
    gameState.day,
    gameState.level,
    gameState.xp,
    gameState.rating,
    gameState.hasCompletedCatSetup,
    gameState.catName,
    gameState.catCoatId,
    gameState.placedShelves.length,
    gameState.stockroom.length,
    gameState.unlockedLicenses.length,
    gameState.claimedMissionIds.length,
    gameState.lastDailyBonusDay,
  ]);

  // Core Start handler (shared by BUKA KEDAI button & Enter/Space shortcut)
  const handleStartShop = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    soundFX.playDoorBell();
    setGameState((prev) => ({
      ...prev,
      phase: 'playing',
      shopMode: 'overview',
      activeModal: prev.hasCompletedCatSetup ? 'none' : 'cat-setup',
    }));
  }, []);

  // Business-day 5Hz customer & clock simulation loop (never 60Hz setState!)
  useEffect(() => {
    if (gameState.phase !== 'playing' || gameState.dayPhase !== 'open') return;

    const TICK_SEC = 0.2;
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        if (prev.phase !== 'playing' || prev.dayPhase !== 'open') return prev;

        let next = {
          ...prev,
          clockMinutes: Math.min(1080, prev.clockMinutes + 0.8),
        };

        // Spawn customers while shop is open before 17:15
        spawnCooldownRef.current -= TICK_SEC;
        const activeCount = next.customers.filter((c) => c.stage !== 'leaving').length;
        const maxConcurrent = Math.min(4, 2 + Math.floor(next.day / 2));

        if (spawnCooldownRef.current <= 0 && activeCount < maxConcurrent && next.clockMinutes < 1035) {
          const spawned = spawnCustomer(next);
          next = spawned.state;
          spawnCooldownRef.current = 5.5 + Math.random() * 3.5;
        }

        // Advance each customer smoothly toward their waypoint
        const speed = 2.1 * TICK_SEC;
        const arrivedBrowseIds: string[] = [];
        const updatedCustomers = [];

        for (const c of next.customers) {
          const cust = { ...c };

          if (cust.stage === 'entering') {
            // Walk inside toward assigned shelf or center of shop
            const shelf = next.placedShelves.find((s) => s.id === cust.targetShelfId);
            const slot = shelf ? FLOOR_SLOTS.find((f) => f.id === shelf.slotId) : null;
            cust.targetX = slot ? slot.x * 0.72 : 0.4;
            cust.targetZ = slot ? Math.max(-2.0, slot.z - 0.6) : 0.2;
          }

          const dx = cust.targetX - cust.x;
          const dz = cust.targetZ - cust.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.14) {
            const step = Math.min(dist, speed);
            cust.x += (dx / dist) * step;
            cust.z += (dz / dist) * step;
          } else {
            cust.x = cust.targetX;
            cust.z = cust.targetZ;

            if (cust.stage === 'entering') {
              cust.stage = 'browsing';
              cust.waitTimer = 1.6;
            } else if (cust.stage === 'browsing') {
              cust.waitTimer -= TICK_SEC;
              if (cust.waitTimer <= 0) {
                arrivedBrowseIds.push(cust.id);
              }
            } else if (cust.stage === 'leaving') {
              // Exited outside the shop — remove
              continue;
            }
          }

          updatedCustomers.push(cust);
        }

        next = { ...next, customers: updatedCustomers };

        for (const id of arrivedBrowseIds) {
          next = pickItemsFromShelvesForCustomer(next, id);
        }

        // End day automatically once closing time (18:00) is reached and shop is clear
        if (next.clockMinutes >= 1080 && next.customers.length === 0) {
          soundFX.playDayComplete();
          return finishBusinessDay(next);
        }

        return next;
      });
    }, 200);

    return () => window.clearInterval(interval);
  }, [gameState.phase, gameState.dayPhase]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (gameState.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartShop();
        }
        return;
      }

      if (e.code === 'KeyM') {
        setGameState((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setGameState((prev) => {
          if (prev.phase === 'paused') {
            return { ...prev, phase: 'playing' };
          }
          if (prev.activeModal !== 'none' && prev.activeModal !== 'cat-setup') {
            return { ...prev, activeModal: 'none' };
          }
          if (prev.shopMode !== 'overview') {
            return { ...prev, shopMode: 'overview' };
          }
          return { ...prev, phase: 'paused' };
        });
        return;
      }

      if (gameState.phase !== 'playing' || gameState.activeModal !== 'none') return;

      if (gameState.shopMode === 'till' && e.code === 'Space') {
        e.preventDefault();
        const activeCust = gameState.customers.find((c) => c.stage === 'at-till');
        const nextItem = activeCust?.items.find((it) => !it.scanned);
        if (activeCust && nextItem) {
          soundFX.playScanBeep();
          triggerBurst(-2.79, 1.35, -1.25, '#68D391');
          setGameState((prev) => scanCustomerItem(prev, activeCust.id, nextItem.id));
        }
        return;
      }

      if (gameState.shopMode === 'overview') {
        if (e.code === 'Digit1') {
          soundFX.playClick();
          setGameState((prev) => ({ ...prev, shopMode: 'till' }));
        } else if (e.code === 'Digit2') {
          soundFX.playClick();
          setGameState((prev) => ({ ...prev, activeModal: 'wholesaler' }));
        } else if (e.code === 'Digit3') {
          soundFX.playClick();
          setNotebookTab('missions');
          setGameState((prev) => ({ ...prev, activeModal: 'notebook' }));
        } else if (e.code === 'Digit4') {
          soundFX.playClick();
          setGameState((prev) => ({ ...prev, shopMode: 'edit' }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.phase, gameState.activeModal, gameState.shopMode, gameState.customers, handleStartShop, triggerBurst]);

  // Action Handlers
  const handleConfirmCat = useCallback((catName: string, catCoatId: string) => {
    soundFX.playCatMeow();
    triggerBurst(-4.2, 1.5, -1.1, '#FF8A80');
    setGameState((prev) => ({
      ...prev,
      catName,
      catCoatId,
      hasCompletedCatSetup: true,
      activeModal: 'none',
      catDialogue:
        prev.placedShelves.length === 0
          ? `Hai, saya ${catName}! Pasar Mini Cikgu Syazwan Samsol dah lama tunggu awak. Klik Ubahsuai untuk pasang rak pertama!`
          : `Meow! Nama baharu saya ${catName} sangat comel!`,
    }));
  }, [triggerBurst]);

  const handlePlaceShelfAtSlot = useCallback(
    (slotId: string) => {
      setGameState((prev) => {
        const res = placeShelf(prev, slotId, selectedShelfType);
        if (!res.ok) {
          soundFX.playError();
          showToast(res.error ?? 'Tidak dapat meletakkan rak di sini.');
          return prev;
        }
        soundFX.playPlaceShelf();
        setSelectedPlacedShelfId(res.shelfId ?? null);
        return res.state;
      });
    },
    [selectedShelfType, showToast],
  );

  const handleQuickPlaceNextSlot = useCallback(() => {
    const occupied = new Set(gameState.placedShelves.map((s) => s.slotId));
    const nextSlot = FLOOR_SLOTS.find((f) => !occupied.has(f.id));
    if (!nextSlot) {
      soundFX.playError();
      showToast('Semua slot lantai sudah penuh!');
      return;
    }
    handlePlaceShelfAtSlot(nextSlot.id);
    triggerBurst(nextSlot.x, 0.85, nextSlot.z, '#74D9AB');
  }, [gameState.placedShelves, handlePlaceShelfAtSlot, showToast, triggerBurst]);

  const handleRemoveSelectedShelf = useCallback(() => {
    if (!selectedPlacedShelfId) return;
    setGameState((prev) => {
      const res = removeShelf(prev, selectedPlacedShelfId);
      if (res.ok) {
        soundFX.playCashRegister();
        showToast(`Rak dijual! Pulangan RM ${res.refund.toFixed(2)}.`);
        setSelectedPlacedShelfId(null);
      }
      return res.state;
    });
  }, [selectedPlacedShelfId, showToast]);

  const handleWholesaleOrder = useCallback(
    (cart: Record<string, number>) => {
      setGameState((prev) => {
        const res = placeWholesaleOrder(prev, cart);
        if (!res.ok) {
          soundFX.playError();
          showToast(res.error ?? 'Pesanan gagal.');
          return prev;
        }
        soundFX.playRestockPop();
        triggerBurst(2.45, 0.8, -3.45, '#FFE07D');
        showToast(`${res.boxesAdded} kotak telah dihantar ke palet stor!`);
        return {
          ...res.state,
          activeModal: 'none',
        };
      });
    },
    [showToast, triggerBurst],
  );

  const handlePurchaseLicense = useCallback(
    (licenseId: string) => {
      setGameState((prev) => {
        const res = purchaseLicense(prev, licenseId);
        if (!res.ok) {
          soundFX.playError();
          showToast(res.error ?? 'Gagal membeli lesen.');
          return prev;
        }
        soundFX.playCashRegister();
        showToast('Lesen baharu berjaya dibuka!');
        return res.state;
      });
    },
    [showToast],
  );

  const handleRestock = useCallback(
    (shelfId?: string) => {
      setGameState((prev) => {
        const res = restockFromStockroom(prev, shelfId);
        if (res.itemsPlaced === 0) {
          soundFX.playError();
          showToast(res.message);
          return prev;
        }
        soundFX.playRestockPop();
        showToast(res.message);
        return res.state;
      });
    },
    [showToast],
  );

  const handleOpenShopDay = useCallback(() => {
    spawnCooldownRef.current = 1.1;
    setGameState((prev) => {
      const res = startBusinessDay(prev);
      soundFX.playDoorBell();
      if (res.warning) showToast(res.warning);
      else showToast('Pasar Mini Cikgu Syazwan Samsol kini DIBUKA!');
      return res.state;
    });
  }, [showToast]);

  const handleEndDayEarly = useCallback(() => {
    soundFX.playDayComplete();
    setGameState((prev) => finishBusinessDay(prev));
  }, []);

  const handleNextDay = useCallback(() => {
    soundFX.playDoorBell();
    setGameState((prev) => startNextDay(prev));
  }, []);

  const handleScanItem = useCallback(
    (customerId: string, itemId: string) => {
      soundFX.playScanBeep();
      triggerBurst(-2.79, 1.35, -1.25, '#68D391');
      setGameState((prev) => scanCustomerItem(prev, customerId, itemId));
    },
    [triggerBurst],
  );

  const handleCompletePayment = useCallback(
    (customerId: string, changeGiven?: number) => {
      setGameState((prev) => {
        const res = completeCustomerCheckout(prev, customerId, changeGiven);
        if (!res.ok) {
          soundFX.playError();
          showToast(res.error ?? 'Bayaran belum selesai.');
          return prev;
        }
        soundFX.playCashRegister();
        triggerBurst(-2.6, 1.4, -0.8, '#F8C842');
        showToast(`Bayaran diterima! +RM ${res.earned.toFixed(2)}`);
        return res.state;
      });
    },
    [showToast, triggerBurst],
  );

  const handlePetCat = useCallback(() => {
    soundFX.playCatMeow();
    triggerBurst(-4.2, 1.55, -1.1, '#FF8A80');
    setGameState((prev) => petShopCat(prev));
  }, [triggerBurst]);

  const handleClaimMission = useCallback(
    (missionId: string) => {
      setGameState((prev) => {
        const res = claimMissionReward(prev, missionId);
        if (!res.ok) return prev;
        soundFX.playCashRegister();
        showToast('Ganjaran misi berjaya dituntut!');
        return res.state;
      });
    },
    [showToast],
  );

  const handleClaimDailyBonus = useCallback(() => {
    setGameState((prev) => {
      const res = claimDailyBonus(prev);
      if (!res.ok) return prev;
      soundFX.playCashRegister();
      showToast(`Bonus Harian +RM ${res.reward.toFixed(2)} diterima!`);
      return { ...res.state, activeModal: 'none' };
    });
  }, [showToast]);

  const handleResetGame = useCallback(() => {
    soundFX.playClick();
    clearSavedGame();
    setSelectedPlacedShelfId(null);
    setGameState(createInitialState({ autostart: false }));
  }, []);

  // Derived counters
  const unclaimedMissions = useMemo(
    () => countUnclaimedCompletedMissions(gameState),
    [gameState],
  );
  const canClaimDaily = gameState.lastDailyBonusDay < gameState.day;
  const activeTillCustomer = useMemo(
    () => gameState.customers.find((c) => c.stage === 'at-till') ?? null,
    [gameState.customers],
  );
  const waitingCustomersCount = useMemo(
    () =>
      gameState.customers.filter((c) => c.stage === 'at-till' || c.stage === 'queuing')
        .length,
    [gameState.customers],
  );

  return (
    <main className="relative w-screen h-screen overflow-hidden select-none">
      {/* Isolated Full-Viewport 3D Cozy Mini-Market World */}
      <ShopScene
        gameState={gameState}
        selectedShelfType={selectedShelfType}
        selectedPlacedShelfId={selectedPlacedShelfId}
        onPlaceShelfAtSlot={handlePlaceShelfAtSlot}
        onSelectPlacedShelf={setSelectedPlacedShelfId}
        onClickShelfInOverview={(shelfId) => handleRestock(shelfId)}
        onClickPallet={() => handleRestock()}
        onClickTill={() => {
          soundFX.playClick();
          setGameState((prev) => ({ ...prev, shopMode: 'till' }));
        }}
        onPetCat={handlePetCat}
        onScanItem={handleScanItem}
        particleBurstNonce={particleBurstNonce}
      />

      {/* TITLE SCREEN OVERLAY */}
      {gameState.phase === 'title' && (
        <TitleOverlay
          gameState={gameState}
          unclaimedMissions={unclaimedMissions}
          canClaimDaily={canClaimDaily}
          onStart={handleStartShop}
          onToggleMute={() => setGameState((prev) => ({ ...prev, muted: !prev.muted }))}
          onOpenDaily={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, activeModal: 'daily-bonus' }));
          }}
          onOpenMissions={() => {
            soundFX.playClick();
            setNotebookTab('missions');
            setGameState((prev) => ({ ...prev, activeModal: 'notebook' }));
          }}
          onResetGame={handleResetGame}
        />
      )}

      {/* MAIN PLAYING HUD (Overview Mode) */}
      {gameState.phase === 'playing' &&
        gameState.shopMode === 'overview' &&
        gameState.dayPhase !== 'summary' && (
          <HudOverlay
            gameState={gameState}
            unclaimedMissions={unclaimedMissions}
            waitingCustomersCount={waitingCustomersCount}
            toastMessage={toastMessage}
            onPause={() => {
              soundFX.playClick();
              setGameState((prev) => ({ ...prev, phase: 'paused' }));
            }}
            onToggleMute={() => setGameState((prev) => ({ ...prev, muted: !prev.muted }))}
            onOpenShopDay={handleOpenShopDay}
            onEndDayEarly={handleEndDayEarly}
            onOpenTill={() => {
              soundFX.playClick();
              setGameState((prev) => ({ ...prev, shopMode: 'till' }));
            }}
            onOpenWholesaler={() => {
              soundFX.playClick();
              setGameState((prev) => ({ ...prev, activeModal: 'wholesaler' }));
            }}
            onOpenNotebook={() => {
              soundFX.playClick();
              setNotebookTab('missions');
              setGameState((prev) => ({ ...prev, activeModal: 'notebook' }));
            }}
            onEnterEditMode={() => {
              soundFX.playClick();
              setSelectedPlacedShelfId(null);
              setGameState((prev) => ({ ...prev, shopMode: 'edit', activeModal: 'none' }));
            }}
            onRestockAll={() => handleRestock()}
            onDismissCatDialogue={() =>
              setGameState((prev) => ({ ...prev, catDialogue: null }))
            }
          />
        )}

      {/* 3D EDIT MODE OVERLAY */}
      {gameState.phase === 'playing' && gameState.shopMode === 'edit' && (
        <EditModeOverlay
          gameState={gameState}
          selectedShelfType={selectedShelfType}
          selectedPlacedShelfId={selectedPlacedShelfId}
          onSelectShelfType={(id) => {
            soundFX.playClick();
            setSelectedShelfType(id);
          }}
          onQuickPlaceNextSlot={handleQuickPlaceNextSlot}
          onRemoveSelectedShelf={handleRemoveSelectedShelf}
          onDone={() => {
            soundFX.playClick();
            setSelectedPlacedShelfId(null);
            setGameState((prev) => ({ ...prev, shopMode: 'overview' }));
          }}
          onPause={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, phase: 'paused' }));
          }}
        />
      )}

      {/* TILL / CHECKOUT OVERLAY */}
      {gameState.phase === 'playing' && gameState.shopMode === 'till' && (
        <TillOverlay
          gameState={gameState}
          activeCustomer={activeTillCustomer}
          queueCount={waitingCustomersCount}
          onScanItem={handleScanItem}
          onCompletePayment={handleCompletePayment}
          onBackToOverview={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, shopMode: 'overview' }));
          }}
        />
      )}

      {/* MODALS */}
      {gameState.activeModal === 'cat-setup' && (
        <CatSetupModal
          initialName={gameState.catName}
          initialCoatId={gameState.catCoatId}
          onPreviewCoat={(coatId) => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, catCoatId: coatId }));
          }}
          onConfirm={handleConfirmCat}
        />
      )}

      {gameState.activeModal === 'wholesaler' && (
        <WholesalerModal
          gameState={gameState}
          onClose={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, activeModal: 'none' }));
          }}
          onOrder={handleWholesaleOrder}
          onPurchaseLicense={handlePurchaseLicense}
        />
      )}

      {gameState.activeModal === 'notebook' && (
        <NotebookModal
          gameState={gameState}
          initialTab={notebookTab}
          onClose={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, activeModal: 'none' }));
          }}
          onClaimMission={handleClaimMission}
          onUpdatePrice={(productId, price) => {
            soundFX.playClick();
            setGameState((prev) => updateProductRetailPrice(prev, productId, price));
          }}
          onRestockAll={() => handleRestock()}
          onPetCat={handlePetCat}
          onOpenCatCustomize={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, activeModal: 'cat-setup' }));
          }}
        />
      )}

      {gameState.activeModal === 'daily-bonus' && (
        <DailyBonusModal
          gameState={gameState}
          onClaim={handleClaimDailyBonus}
          onClose={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, activeModal: 'none' }));
          }}
        />
      )}

      {gameState.phase === 'playing' && gameState.dayPhase === 'summary' && (
        <DaySummaryModal gameState={gameState} onNextDay={handleNextDay} />
      )}

      {gameState.phase === 'paused' && (
        <PauseModal
          muted={gameState.muted}
          onResume={() => {
            soundFX.playClick();
            setGameState((prev) => ({ ...prev, phase: 'playing' }));
          }}
          onToggleMute={() => setGameState((prev) => ({ ...prev, muted: !prev.muted }))}
          onReturnTitle={() => {
            soundFX.playClick();
            setGameState((prev) => ({
              ...prev,
              phase: 'title',
              shopMode: 'overview',
              activeModal: 'none',
            }));
          }}
          onResetGame={handleResetGame}
        />
      )}
    </main>
  );
}
