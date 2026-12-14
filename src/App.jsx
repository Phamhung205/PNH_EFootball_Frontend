// ============================================================
// FRONTEND - FILE THAY TOÀN BỘ
// src/App.jsx
// ============================================================

import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  lazy,
  Suspense,
  useRef,
} from 'react';

import Layout from './pages/Layout';
import AuthPage from './pages/AuthPage';

import HomePage from './pages/home/HomePage';
import TournamentList from './pages/home/TournamentList';
import CreateTournamentForm from './pages/home/CreateTournamentForm';

import TournamentWorkspace from './pages/TournamentWorkspace';

import TournamentOverview from './pages/tournament/TournamentOverview';
import ChatPage from './pages/tournament/ChatPage';
import TeamManager from './pages/tournament/TeamManager';
import GroupSetup from './pages/dashboard/GroupSetup';
import Schedule from './pages/tournament/Schedule';
import Standings from './pages/dashboard/Standings';
import { useTournamentRealtime } from './services/realtime';
import KnockoutBracket from './pages/tournament/KnockoutBracket';
import ExportPage from './pages/tournament/ExportPage';
import FeePage from './pages/tournament/FeePage';
import QualifiedTeams from './pages/tournament/QualifiedTeams';
import ActivationGate from './pages/tournament/ActivationGate';
import TournamentSettings from './pages/tournament/TournamentSettings';

import Profile from './pages/account/Profile';
import ChangePassword from './pages/account/ChangePassword';
import Subscription from './pages/account/Subscription';
import MyRegistrations from './pages/account/MyRegistrations';

import Permissions from './pages/admin/admin/Permissions';
import UISettings from './pages/admin/admin/UISettings';
import PaymentApproval from './pages/admin/admin/PaymentApproval';
import ChampionManager from './pages/admin/admin/ChampionManager';
// Trang quản lý giải hệ thống chỉ ADMIN dùng -> chỉ tải khi mở (không làm nặng trang cho người khác)
const SystemCompetitionManager = lazy(
  () => import('./pages/admin/admin/SystemCompetitionManager')
);
// Trang quản lý tài khoản (cấp lại mật khẩu) chỉ ADMIN dùng -> chỉ tải khi mở
const UserAccountManager = lazy(
  () => import('./pages/admin/admin/UserAccountManager')
);
import TikTokDownloader from './pages/admin/admin/TikTokDownloader';

import ChampionHall from './pages/ChampionHall';

import {
  User,
  KeyRound,
  CreditCard,
  Shield,
  Palette,
  ClipboardList,
  Wallet,
  Lock,
  Medal,
  Download,
  Trophy,
} from 'lucide-react';

import {
  tournamentApi,
  teamApi,
  matchApi,
  standingApi,
  warmupServer,
} from './services/api';



import ChatWidget from './components/ChatWidget';

const AccountLayout = ({
  activeTab,
  onTab,
  user,
  darkMode,
  language = 'vi',
  children,
}) => {
  const dm =
    darkMode;

  const tr = (
    vi,
    en
  ) =>
    language === 'en'
      ? en
      : vi;

  const isAdmin =
    (
      user?.role || ''
    ).toLowerCase() ===
    'admin';

  const MENU = [
    {
      id: 'profile',
      icon: User,
      label: tr(
        'Hồ Sơ Cá Nhân',
        'My Profile'
      ),
    },

    {
      id: 'my-registrations',
      icon: ClipboardList,
      label: tr(
        'Giải Đã Đăng Ký',
        'My Registrations'
      ),
    },

    {
      id: 'change-pwd',
      icon: KeyRound,
      label: tr(
        'Đổi Mật Khẩu',
        'Change Password'
      ),
    },

    {
      id: 'subscription',
      icon: CreditCard,
      label: tr(
        'Gói Đăng Ký',
        'Subscription'
      ),
    },
  ];

  if (isAdmin) {
    MENU.push(
      {
        id: 'payment-approval',
        icon: Wallet,
        label: tr(
          'Duyệt Thanh Toán',
          'Payment Approval'
        ),
      },

      {
        id: 'user-accounts',
        icon: KeyRound,
        label: tr(
          'Quản Lý Tài Khoản',
          'User Accounts'
        ),
      },

      {
        id: 'permissions',
        icon: Shield,
        label: tr(
          'Phân Quyền',
          'Permissions'
        ),
      },

      {
        id: 'ui-settings',
        icon: Palette,
        label: tr(
          'Cài Đặt Giao Diện',
          'Interface Settings'
        ),
      },

      {
        id: 'champion-manager',
        icon: Medal,
        label: tr(
          'Quản Lý Nhà Vô Địch',
          'Champion Management'
        ),
      },

      {
        id: 'system-competitions',
        icon: Trophy,
        label: tr(
          'Giải Hệ Thống',
          'System Leagues'
        ),
      },

      {
        id: 'tiktok-downloader',
        icon: Download,
        label: tr('Tải Video TikTok', 'TikTok Downloader'),
      }
    );
  }

  // Điện thoại: menu là 1 hàng chip cuộn ngang (gọn). Tự cuộn tới mục đang chọn.
  const barRef = useRef(null);
  useEffect(() => {
    barRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [activeTab]);
  const firstAdminIdx = MENU.findIndex((i) => i.id === 'payment-approval');

  return (
    <div
      className="
        max-w-7xl
        mx-auto
        p-4
        md:p-6
        flex
        flex-col
        md:flex-row
        gap-6
        min-h-[calc(100vh-4rem)]
      "
      style={{
        animation:
          'fadeUp .25s ease-out both',
      }}
    >
      <aside
        ref={barRef}
        className={`
          w-full
          md:w-60
          shrink-0
          p-2
          md:p-3.5
          rounded-2xl
          border
          flex
          md:block
          gap-1.5
          md:gap-0
          md:space-y-1
          overflow-x-auto
          md:overflow-visible
          [scrollbar-width:none]
          [&::-webkit-scrollbar]:hidden
          ${
            dm
              ? 'bg-white/4 border-white/8'
              : 'bg-white border-slate-200 shadow-sm'
          }
        `}
      >
        <p
          className={`
            hidden
            md:block
            text-[10px]
            font-black
            tracking-widest
            uppercase
            px-3
            py-2
            ${
              dm
                ? 'text-slate-500'
                : 'text-slate-400'
            }
          `}
        >
          {tr(
            'TÀI KHOẢN',
            'ACCOUNT'
          )}
        </p>

        {MENU.map(
          (item, idx) => {
            const Icon =
              item.icon;

            const isSel =
              activeTab ===
              item.id;

            return (
              <React.Fragment key={item.id}>
                {idx === firstAdminIdx && firstAdminIdx > 0 && (
                  <span
                    aria-hidden="true"
                    className={`md:hidden shrink-0 self-center h-6 w-px mx-1 ${
                      dm ? 'bg-white/20' : 'bg-slate-300'
                    }`}
                  />
                )}
                <button
                  data-active={isSel ? 'true' : 'false'}
                  onClick={() =>
                    onTab(
                      item.id
                    )
                  }
                  className={`
                    shrink-0
                    md:shrink
                    md:w-full
                    whitespace-nowrap
                    md:whitespace-normal
                    flex
                    items-center
                    gap-2
                    md:gap-3
                    px-3
                    md:px-3.5
                    py-2
                    md:py-2.5
                    rounded-xl
                    text-[13px]
                    md:text-sm
                    font-semibold
                    transition-all

                    ${
                      isSel
                        ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/5 text-white border border-emerald-500/20 shadow-sm'
                        : dm
                          ? 'text-slate-400 hover:text-white hover:bg-white/6 border border-transparent'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                    }
                  `}
                >
                  <Icon
                    size={16}
                    className={
                      isSel
                        ? 'text-emerald-400'
                        : 'opacity-60'
                    }
                  />

                  <span>
                    {
                      item.label
                    }
                  </span>
                </button>
              </React.Fragment>
            );
          }
        )}
      </aside>

      <div
        className="
          flex-1
          min-w-0
        "
      >
        {children}
      </div>
    </div>
  );
};

const ActivationContext =
  React.createContext({
    unlocked: true,

    refresh: () => {},
  });

const ActivationProvider = ({
  tournamentId,
  children,
}) => {
  const [
    unlocked,
    setUnlocked,
  ] = useState(true);

  const [
    checked,
    setChecked,
  ] = useState(false);

  const refresh =
    React.useCallback(() => {
      if (!tournamentId) {
        setUnlocked(true);

        setChecked(true);

        return;
      }

      tournamentApi
        .getActivation(
          tournamentId
        )
        .then((res) =>
          setUnlocked(
            !!(
              res?.isPaid ||
              res?.isFree
            )
          )
        )
        .catch(() =>
          setUnlocked(true)
        )
        .finally(() =>
          setChecked(true)
        );
    }, [tournamentId]);

  useEffect(() => {
    setChecked(false);

    refresh();
  }, [refresh]);

  const value =
    React.useMemo(
      () => ({
        unlocked,
        checked,
        refresh,
      }),
      [
        unlocked,
        checked,
        refresh,
      ]
    );

  return (
    <ActivationContext.Provider
      value={value}
    >
      {children}
    </ActivationContext.Provider>
  );
};

const LockedTab = ({
  tournamentId,
  language,
  darkMode,
  children,
}) => {
  const tr = (
    vi,
    en
  ) =>
    language === 'en'
      ? en
      : vi;

  const {
    unlocked,
    checked,
    refresh,
  } =
    React.useContext(
      ActivationContext
    );

  const [
    showPay,
    setShowPay,
  ] = useState(false);

  const [
    fee,
    setFee,
  ] = useState(0);

  const [
    hasTeams,
    setHasTeams,
  ] = useState(true);

  useEffect(() => {
    let alive = true;

    if (
      unlocked ||
      !tournamentId
    ) {
      return;
    }

    tournamentApi
      .getActivation(
        tournamentId
      )
      .then((r) => {
        if (!alive) {
          return;
        }

        setFee(
          Number(
            r?.fee || 0
          )
        );

        setHasTeams(
          r?.hasTeams !== false
        );
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [
    unlocked,
    tournamentId,
  ]);

  if (!checked) {
    return (
      <div
        className="
          flex
          items-center
          justify-center
          py-16
          text-sm
          text-white/40
        "
      >
        {tr(
          'Đang kiểm tra...',
          'Checking...'
        )}
      </div>
    );
  }

  if (unlocked) {
    return children;
  }

  return (
    <div
      className="
        p-4
        sm:p-6
        space-y-4
      "
    >
      <button
        onClick={() =>
          setShowPay(
            (v) => !v
          )
        }
        className="
          w-full
          flex
          items-center
          gap-3
          px-4
          py-3.5
          rounded-2xl
          bg-amber-500/12
          border
          border-amber-500/35
          hover:bg-amber-500/18
          transition-all
          text-left
        "
      >
        <Lock
          size={18}
          className="
            text-amber-400
            shrink-0
          "
        />

        <div
          className="
            min-w-0
            flex-1
          "
        >
          <p
            className="
              text-sm
              font-black
              text-amber-300
            "
          >
            {tr(
              'Tính năng này cần kích hoạt giải',
              'This feature requires activation'
            )}
          </p>

          <p
            className="
              text-[11px]
              text-amber-200/70
              mt-0.5
            "
          >
            {!hasTeams
              ? tr(
                  'Cần nhập đội tham dự trước mới tính được phí. Nhấn để xem chi tiết.',
                  'Add teams first so the fee can be calculated. Tap for details.'
                )
              : fee > 0
                ? tr(
                    `Phải trả phí ${fee.toLocaleString(
                      'vi-VN'
                    )}đ để dùng. Nhấn để xem cách đăng ký.`,
                    `Costs ${fee.toLocaleString(
                      'vi-VN'
                    )}đ to unlock. Tap to see how to register.`
                  )
                : tr(
                    'Nhấn để xem cách đăng ký.',
                    'Tap to see how to register.'
                  )}
          </p>
        </div>

        <span
          className="
            shrink-0
            text-[11px]
            font-black
            px-2.5
            py-1
            rounded-full
            bg-amber-500/25
            text-amber-200
          "
        >
          {showPay
            ? tr(
                'Ẩn',
                'Hide'
              )
            : tr(
                'Đăng ký',
                'Activate'
              )}
        </span>
      </button>

      {showPay && (
        <ActivationGate
          tournamentId={
            tournamentId
          }
          language={
            language
          }
          darkMode={
            darkMode
          }
          onUnlocked={
            refresh
          }
        />
      )}

      <div
        className="
          relative
          rounded-3xl
          overflow-hidden
        "
      >
        <div
          className="
            opacity-40
            pointer-events-none
            select-none
          "
          aria-hidden="true"
        >
          {children}
        </div>

        <div
          className="
            absolute
            inset-0
            cursor-not-allowed
          "
          onClick={() =>
            setShowPay(true)
          }
        />
      </div>
    </div>
  );
};

const App = () => {
  const [
    isLoggedIn,
    setIsLoggedIn,
  ] = useState(
    !!localStorage.getItem(
      'token'
    )
  );

  const [
    user,
    setUser,
  ] = useState(() => {
    if (
      !localStorage.getItem(
        'token'
      )
    ) {
      return null;
    }

    try {
      const saved =
        JSON.parse(
          localStorage.getItem(
            'user'
          ) || 'null'
        );

      if (saved) {
        return saved;
      }
    } catch {}

    return {
      name: 'Người dùng',
      email: 'user@guest.com',
      role: 'User',
      plan: 'free',
    };
  });

  const [
    currentView,
    setCurrentView,
  ] = useState('home');

  const [
    activeAccountTab,
    setActiveAccountTab,
  ] = useState('profile');

  const [
    activeTournamentId,
    setActiveTournamentId,
  ] = useState(null);

  const [
    chatTournamentId,
    setChatTournamentId,
  ] = useState(() => {
    try {
      const p =
        new URLSearchParams(
          window.location.search
        );

      const c =
        p.get('chat');

      return c
        ? parseInt(
            c,
            10
          )
        : null;
    } catch {
      return null;
    }
  });

  const [
    activeTab,
    setActiveTab,
  ] = useState(
    'overview'
  );

  const [
    darkMode,
    setDarkMode,
  ] = useState(true);

  const [
    language,
    setLanguage,
  ] = useState(
    () =>
      (typeof localStorage !==
        'undefined' &&
        localStorage.getItem(
          'lang'
        )) ||
      'vi'
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        'lang',
        language
      );
    } catch {}
  }, [language]);

  const [
    tournaments,
    setTournaments,
  ] = useState([]);

  const [
    teams,
    setTeams,
  ] = useState([]);

  const [
    matches,
    setMatches,
  ] = useState([]);

  const [
    standings,
    setStandings,
  ] = useState([]);

  const [
    groups,
    setGroups,
  ] = useState({});

  const [
    loadingData,
    setLoadingData,
  ] = useState(false);

  useEffect(() => {
    warmupServer();
  }, []);

  // Trang thai may chu: true khi backend tat / 503 -> hien banner thay vi trang trong
  const [serverDown, setServerDown] = useState(false);

  const loadTournaments =
    useCallback(async () => {
      try {
        const list =
          await tournamentApi.getAll();

        setTournaments(list);
        setServerDown(false);

        // Luu cache de lan sau van co du lieu khi backend ngu / tat
        try {
          localStorage.setItem('tournaments_cache', JSON.stringify(list));
        } catch { /* bo qua */ }
      } catch (e) {
        console.warn('Load tournaments:', e.message);

        if (e.isServerDown) {
          setServerDown(true);

          // Dung du lieu cu (neu co) de trang khong bi trong
          try {
            const cached = JSON.parse(localStorage.getItem('tournaments_cache') || 'null');
            if (Array.isArray(cached) && cached.length) {
              setTournaments((prev) => (prev && prev.length ? prev : cached));
            }
          } catch { /* bo qua */ }
        }
      }
    }, []);

  // Backend tat -> tu thu lai moi 20s; khi backend bat lai thi banner tu mat
  useEffect(() => {
    if (!serverDown || !isLoggedIn) return undefined;
    const id = setInterval(() => { loadTournaments(); }, 20000);
    return () => clearInterval(id);
  }, [serverDown, isLoggedIn, loadTournaments]);

  useEffect(() => {
    if (isLoggedIn) {
      loadTournaments();
    }
  }, [
    isLoggedIn,
    loadTournaments,
  ]);

  const loadSeqRef =
    React.useRef(0);

  const loadTournamentDetail =
    useCallback(
      async (
        tid,
        opts = {}
      ) => {
        if (!tid) {
          return;
        }

        const {
          silent = false,
        } = opts;

        const mySeq =
          ++loadSeqRef.current;

        if (!silent) {
          setTeams([]);
          setMatches([]);
          setStandings([]);
        }

        setLoadingData(true);

        try {
          const tms =
            await teamApi
              .getByTournament(
                tid
              )
              .catch(
                () => []
              );

          if (
            mySeq !==
            loadSeqRef.current
          ) {
            return;
          }

          setTeams(
            (
              tms || []
            ).filter(
              (t) =>
                String(
                  t.tournamentId
                ) ===
                String(tid)
            )
          );

          setLoadingData(
            false
          );

          matchApi
            .getByTournament(
              tid
            )
            .then((mts) => {
              if (
                mySeq ===
                loadSeqRef.current
              ) {
                setMatches(
                  mts || []
                );
              }
            })
            .catch(() => {});

          standingApi
            .get(tid)
            .then((stand) => {
              if (
                mySeq ===
                loadSeqRef.current
              ) {
                setStandings(
                  stand || []
                );
              }
            })
            .catch(() => {});
        } catch (e) {
          console.warn(
            'Load detail:',
            e.message
          );
        } finally {
          if (
            mySeq ===
            loadSeqRef.current
          ) {
            setLoadingData(
              false
            );
          }
        }
      },
      []
    );

  useEffect(() => {
    if (
      activeTournamentId
    ) {
      loadTournamentDetail(
        activeTournamentId
      );
    }
  }, [
    activeTournamentId,
    loadTournamentDetail,
  ]);

  // REALTIME: ti so / lich / bang xep hang thay doi -> tai lai am tham (khong nhay man hinh)
  useTournamentRealtime(
    activeTournamentId,
    () => {
      if (activeTournamentId) {
        loadTournamentDetail(
          activeTournamentId,
          { silent: true }
        );
      }
    }
  );

  const fullActiveTournament =
    useMemo(() => {
      if (
        !activeTournamentId
      ) {
        return null;
      }

      const base =
        tournaments.find(
          (t) =>
            String(t.id) ===
            String(
              activeTournamentId
            )
        );

      if (!base) {
        return null;
      }

      return {
        ...base,
        teams,
        matches,
        standings,
        groups:
          groups[
            activeTournamentId
          ] || {},
      };
    }, [
      activeTournamentId,
      tournaments,
      teams,
      matches,
      standings,
      groups,
    ]);

  const onNavigate =
    useCallback(
      (
        view,
        accountTab = null
      ) => {
        const authRequiredViews =
          [
            'tournaments',
            'create',
            'account',
          ];

        if (
          authRequiredViews.includes(
            view
          ) &&
          !isLoggedIn
        ) {
          setActiveTournamentId(
            null
          );

          setCurrentView(
            'auth'
          );

          return;
        }

        if (
          view === 'auth' &&
          isLoggedIn
        ) {
          view = 'home';
        }

        setActiveTournamentId(
          null
        );

        setCurrentView(
          view
        );

        if (accountTab) {
          setActiveAccountTab(
            accountTab
          );
        }

        if (
          view ===
          'tournaments'
        ) {
          loadTournaments();
        }
      },
      [
        isLoggedIn,
        loadTournaments,
      ]
    );

  const onEnterTournament =
    useCallback(
      (tid) => {
        if (!isLoggedIn) {
          setCurrentView(
            'auth'
          );

          return;
        }

        setActiveTournamentId(
          tid
        );

        setActiveTab(
          'overview'
        );
      },
      [isLoggedIn]
    );

  const onExitTournament =
    useCallback(() => {
      setActiveTournamentId(
        null
      );

      setCurrentView(
        'tournaments'
      );

      loadTournaments();
    }, [loadTournaments]);

  const handleTournamentCreated =
    useCallback(
      async (newTour) => {
        const created =
          await tournamentApi.create(
            {
              name:
                newTour.name,
              systemCompetition: newTour.systemCompetition,
              season: newTour.season,

              format:
                newTour.format ||
                'League',

              status:
                newTour.status ||
                'Sắp khởi tranh',

              description:
                newTour.description ||
                '',

              maxTeams:
                newTour.maxTeams ||
                16,

              logo:
                newTour.logo ||
                newTour.logoUrl ||
                '',
            }
          );

        await loadTournaments();

        if (created?.id) {
          setActiveTournamentId(
            created.id
          );

          setActiveTab(
            'teams'
          );
        }
      },
      [loadTournaments]
    );

  const handleTournamentUpdate =
    useCallback(
      async (updated) => {
        const tid =
          updated.id ||
          activeTournamentId;

        if (!tid) {
          return;
        }

        if (
          updated.systemCompetition !== undefined ||
          updated.season !== undefined ||
          updated.name !==
            undefined ||
          updated.status !==
            undefined ||
          updated.format !==
            undefined ||
          updated.logo !==
            undefined ||
          updated.allowRegistration !==
            undefined ||
          updated.chatEnabled !==
            undefined
        ) {
          await tournamentApi.update(
            tid,
            {
              name:
                updated.name,
              season: updated.season,
              ...(String(user?.role || '').toLowerCase() === 'admin' && updated.systemCompetition !== undefined ? { systemCompetition: updated.systemCompetition } : {}),

              format:
                updated.format,

              status:
                updated.status,

              description:
                updated.description,

              logo:
                updated.logo,

              allowRegistration:
                updated.allowRegistration,

              chatEnabled:
                updated.chatEnabled,
            }
          );


        }

        if (
          updated.matches
        ) {
          setMatches(
            updated.matches
          );

          await loadTournamentDetail(
            tid
          );
        }

        setTournaments(
          (prev) =>
            prev.map((t) =>
              String(
                t.id
              ) ===
              String(tid)
                ? {
                    ...t,
                    ...(updated.season !== undefined ? { season: updated.season } : {}),
              ...(String(user?.role || '').toLowerCase() === 'admin' && updated.systemCompetition !== undefined ? { systemCompetition: updated.systemCompetition } : {}),

                    ...(updated.name !==
                    undefined
                      ? {
                          name:
                            updated.name,

                        }
                      : {}),

                    ...(updated.status !==
                    undefined
                      ? {
                          status:
                            updated.status,
                        }
                      : {}),

                    ...(updated.format !==
                    undefined
                      ? {
                          format:
                            updated.format,
                        }
                      : {}),

                    ...(updated.logo !==
                    undefined
                      ? {
                          logo:
                            updated.logo,
                        }
                      : {}),

                    ...(updated.allowRegistration !==
                    undefined
                      ? {
                          allowRegistration:
                            updated.allowRegistration,
                        }
                      : {}),

                    ...(updated.chatEnabled !==
                    undefined
                      ? {
                          chatEnabled:
                            updated.chatEnabled,
                        }
                      : {}),
                  }
                : t
            )
        );

        loadTournaments();
      },
      [
        activeTournamentId,
        tournaments,
        user?.role,
        loadTournaments,
        loadTournamentDetail,
      ]
    );

  const handleTournamentDelete =
    useCallback(
      async () => {
        if (
          !activeTournamentId
        ) {
          return;
        }

        try {
          await tournamentApi.remove(
            activeTournamentId
          );

          setActiveTournamentId(
            null
          );

          setCurrentView(
            'tournaments'
          );

          loadTournaments();
        } catch (e) {
          alert(
            'Lỗi xóa giải: ' +
              e.message
          );
        }
      },
      [
        activeTournamentId,
        loadTournaments,
      ]
    );

  const handleGroupsChange =
    useCallback(
      (newGroups) => {
        if (
          !activeTournamentId
        ) {
          return;
        }

        setGroups(
          (prev) => ({
            ...prev,

            [activeTournamentId]:
              newGroups,
          })
        );
      },
      [activeTournamentId]
    );

  const handleUpdateUser =
    useCallback(
      (updatedUser) => {
        setUser(
          updatedUser
        );

        try {
          localStorage.setItem(
            'user',
            JSON.stringify(
              updatedUser
            )
          );
        } catch {}
      },
      []
    );

  const onLogout =
    useCallback(() => {
      localStorage.removeItem(
        'token'
      );

      localStorage.removeItem(
        'user'
      );

      setIsLoggedIn(false);

      setUser(null);

      setCurrentView(
        'home'
      );

      setActiveTournamentId(
        null
      );

      setTournaments([]);

      setTeams([]);

      setMatches([]);

      setStandings([]);
    }, []);

  const closeChatPage =
    useCallback(() => {
      setChatTournamentId(
        null
      );

      try {
        const url =
          new URL(
            window.location.href
          );

        url.searchParams.delete(
          'chat'
        );

        window.history.replaceState(
          {},
          '',
          url.pathname +
            url.search
        );
      } catch {}
    }, []);

  if (chatTournamentId) {
    return (
      <ChatPage
        tournamentId={
          chatTournamentId
        }
        currentUser={
          isLoggedIn
            ? user
            : null
        }
        darkMode={
          darkMode
        }
        language={
          language
        }
        onBack={
          closeChatPage
        }
      />
    );
  }

  if (
    currentView ===
    'auth'
  ) {
    return (
      <AuthPage
        darkMode={
          darkMode
        }
        language={
          language
        }
        onLogin={(
          userData
        ) => {
          setIsLoggedIn(
            true
          );

          const em =
            (
              userData?.email ||
              ''
            ).toLowerCase();

          const ADMIN_FALLBACK =
            [
              'aadmin588@gmail.com',
            ];

          let role =
            (
              userData?.role ||
              ''
            ).toString();

          if (!role) {
            role =
              ADMIN_FALLBACK.includes(
                em
              )
                ? 'Admin'
                : 'User';
          }

          role =
            role.toLowerCase() ===
            'admin'
              ? 'Admin'
              : 'User';

          const u = {
            id:
              userData?.id ??
              userData?.Id ??
              null,

            name:
              userData?.name ||
              userData?.fullName ||
              (role ===
              'Admin'
                ? 'Admin'
                : 'Người dùng'),

            email:
              em ||
              'user@guest.com',

            role,

            plan:
              userData?.plan ||
              userData?.Plan ||
              'free',

            planExpiry:
              userData?.planExpiry ||
              userData?.PlanExpiry ||
              null,

            avatar:
              userData?.avatar ||
              userData?.avatarUrl ||
              '',
          };

          localStorage.setItem(
            'user',
            JSON.stringify(
              u
            )
          );

          setUser(u);

          setCurrentView(
            'home'
          );
        }}
      />
    );
  }

  if (
    activeTournamentId &&
    fullActiveTournament
  ) {
    const isUserAdmin =
      (
        user?.role || ''
      ).toLowerCase() ===
      'admin';

    const canManageActive =
      isUserAdmin ||
      (
        user?.id != null &&
        fullActiveTournament?.createdByUserId !=
          null &&
        fullActiveTournament.createdByUserId ===
          user.id
      );

    let activeWorkspaceView =
      null;

    switch (activeTab) {
      case 'overview':
        activeWorkspaceView = (
          <TournamentOverview
            tournament={
              fullActiveTournament
            }
            user={user}
            darkMode={
              darkMode
            }
            language={
              language
            }
            onNavigate={
              setActiveTab
            }
            onUpdate={
              handleTournamentUpdate
            }
          />
        );
        break;

      case 'teams':
        activeWorkspaceView = (
          <TeamManager
            tournament={
              fullActiveTournament
            }
            darkMode={
              darkMode
            }
            language={
              language
            }
            isAdmin={
              canManageActive
            }
            onUpdate={
              handleTournamentUpdate
            }
            onReload={() =>
              loadTournamentDetail(
                activeTournamentId,
                {
                  silent:
                    true,
                }
              )
            }
          />
        );
        break;

      case 'groups':
        activeWorkspaceView = (
          <LockedTab
            tournamentId={
              activeTournamentId
            }
            language={
              language
            }
            darkMode={
              darkMode
            }
          >
            <GroupSetup
              darkMode={
                darkMode
              }
              language={
                language
              }
              teams={
                fullActiveTournament.teams
              }
              activeTournament={
                fullActiveTournament
              }
              groups={
                fullActiveTournament.groups
              }
              isAdmin={
                canManageActive
              }
              matches={
                fullActiveTournament.matches
              }
              onGoToTab={
                setActiveTab
              }
              onGroupsChange={
                handleGroupsChange
              }
              onReload={() =>
                loadTournamentDetail(
                  activeTournamentId
                )
              }
            />
          </LockedTab>
        );
        break;

      case 'schedule':
        activeWorkspaceView = (
          <LockedTab
            tournamentId={
              activeTournamentId
            }
            language={
              language
            }
            darkMode={
              darkMode
            }
          >
            <Schedule
              tournament={
                fullActiveTournament
              }
              darkMode={
                darkMode
              }
              language={
                language
              }
              isAdmin={
                canManageActive
              }
              onUpdate={
                handleTournamentUpdate
              }
            />
          </LockedTab>
        );
        break;

      case 'standings':
        activeWorkspaceView = (
          <Standings
            darkMode={
              darkMode
            }
            language={
              language
            }
            teams={
              fullActiveTournament.teams
            }
            matches={
              fullActiveTournament.matches
            }
            groups={
              fullActiveTournament.groups
            }
            tournamentId={
              fullActiveTournament.id
            }
            standings={
              fullActiveTournament.standings
            }
            tournamentInfo={
              fullActiveTournament
            }
          />
        );
        break;

      case 'knockout':
        activeWorkspaceView = (
          <LockedTab
            tournamentId={
              activeTournamentId
            }
            language={
              language
            }
            darkMode={
              darkMode
            }
          >
            <KnockoutBracket
              tournament={
                fullActiveTournament
              }
              teams={
                fullActiveTournament.teams
              }
              tournamentName={
                fullActiveTournament.name
              }
              isAdmin={
                canManageActive
              }
              language={
                language
              }
            />
          </LockedTab>
        );
        break;

      case 'qualified':
        activeWorkspaceView = (
          <QualifiedTeams
            tournament={
              fullActiveTournament
            }
            tournamentName={
              fullActiveTournament.name
            }
            language={
              language
            }
            isAdmin={
              canManageActive
            }
          />
        );
        break;

      case 'fund':
        activeWorkspaceView = (
          <FeePage
            tournamentId={
              activeTournamentId
            }
            tournament={
              fullActiveTournament
            }
            currentUser={
              user
            }
            darkMode={
              darkMode
            }
            language={
              language
            }
          />
        );
        break;

      case 'export':
        activeWorkspaceView = (
          <ExportPage
            tournament={
              fullActiveTournament
            }
            darkMode={
              darkMode
            }
            language={
              language
            }
            userPlan={
              user?.plan ||
              'free'
            }
          />
        );
        break;

      case 'settings':
        activeWorkspaceView = (
          <TournamentSettings isSystemAdmin={String(user?.role || '').toLowerCase() === 'admin'}
            tournament={
              fullActiveTournament
            }
            darkMode={
              darkMode
            }
            language={
              language
            }
            isAdmin={
              canManageActive
            }
            onUpdate={
              handleTournamentUpdate
            }
            onDelete={
              handleTournamentDelete
            }
          />
        );
        break;

      default:
        activeWorkspaceView = (
          <div
            className="
              p-8
              text-center
              opacity-50
            "
          >
            Component Not Found
          </div>
        );
    }

    return (
      <ActivationProvider
        tournamentId={
          activeTournamentId
        }
      >
        <TournamentWorkspace
          user={user}
          tournament={
            fullActiveTournament
          }
          activeTab={
            activeTab
          }
          onTab={
            setActiveTab
          }
          onExit={
            onExitTournament
          }
          darkMode={
            darkMode
          }
          setDarkMode={
            setDarkMode
          }
          language={
            language
          }
          onLogout={
            onLogout
          }
        >
          <div
            key={
              activeTab
            }
            style={{
              animation:
                'fadeUp .22s ease-out both',
            }}
          >
            {
              activeWorkspaceView
            }
          </div>
        </TournamentWorkspace>
      </ActivationProvider>
    );
  }

  let activeMainView =
    null;

  switch (
    currentView
  ) {
    case 'home':
      activeMainView = (
        <HomePage
          darkMode={
            darkMode
          }
          onNavigate={
            onNavigate
          }
          language={
            language
          }
        />
      );
      break;

    case 'tournaments':
      activeMainView = (
        <>
        {serverDown && (
          <div className="mx-6 mt-6 max-w-7xl xl:mx-auto rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm font-semibold text-amber-500">
              {language === 'en'
                ? 'The server is temporarily offline. Retrying automatically...'
                : 'Máy chủ đang tạm ngưng/bảo trì. Hệ thống sẽ tự thử lại, bạn có thể bấm Thử lại.'}
            </span>
            <button type="button" onClick={loadTournaments}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600">
              {language === 'en' ? 'Retry' : 'Thử lại'}
            </button>
          </div>
        )}
        <TournamentList
          tournaments={
            tournaments
          }
          darkMode={
            darkMode
          }
          language={
            language
          }
          onEnter={
            onEnterTournament
          }
          onCreateNew={() =>
            onNavigate(
              'create'
            )
          }
          user={user}
        />
        </>
      );
      break;

    case 'create':
      activeMainView = (
        <CreateTournamentForm isAdmin={String(user?.role || '').toLowerCase() === 'admin'}
          darkMode={
            darkMode
          }
          language={
            language
          }
          onCreated={
            handleTournamentCreated
          }
          onCancel={() =>
            onNavigate(
              'tournaments'
            )
          }
          userPlan={
            user?.plan ||
            'free'
          }
        />
      );
      break;

    case 'system-competitions':
      activeMainView =
        String(user?.role || '').toLowerCase() === 'admin' ? (
          <Suspense
            fallback={
              <div className="p-8 text-center opacity-70">
                {language === 'en'
                  ? 'Loading...'
                  : 'Đang tải...'}
              </div>
            }
          >
            <SystemCompetitionManager
              darkMode={darkMode}
              language={language}
            />
          </Suspense>
        ) : (
          <div className="p-8 text-center opacity-70">
            {language === 'en'
              ? 'This section is for ADMIN only.'
              : 'Mục này chỉ dành cho ADMIN.'}
          </div>
        );
      break;

    case 'standings':
      activeMainView = (
        <ChampionHall
          darkMode={
            darkMode
          }
          language={
            language
          }
        />
      );
      break;

    case 'account': {
      let accountSubView =
        null;

      const isUserAdminAcct =
        (
          user?.role || ''
        ).toLowerCase() ===
        'admin';

      if (
        (
          activeAccountTab ===
            'permissions' ||
          activeAccountTab ===
            'ui-settings' ||
          activeAccountTab ===
            'payment-approval' ||
          activeAccountTab ===
            'champion-manager' ||
          activeAccountTab ===
            'system-competitions' ||
          activeAccountTab ===
            'user-accounts' ||
          activeAccountTab ===
            'tiktok-downloader'
        ) &&
        !isUserAdminAcct
      ) {
        accountSubView = (
          <div
            className="
              p-8
              text-center
            "
          >
            <div
              className="
                inline-flex
                items-center
                justify-center
                w-16
                h-16
                rounded-2xl
                bg-red-500/15
                mb-4
              "
            >
              <Shield
                size={28}
                className="
                  text-red-400
                "
              />
            </div>

            <h3
              className="
                text-lg
                font-black
                text-white
                mb-2
              "
            >
              Không có quyền truy cập
            </h3>

            <p
              className="
                text-sm
                text-slate-400
              "
            >
              Chỉ Quản trị viên
              (Admin) mới có thể
              xem trang này.
            </p>
          </div>
        );
      } else {
        switch (
          activeAccountTab
        ) {
          case 'profile':
            accountSubView = (
              <Profile
                darkMode={
                  darkMode
                }
                language={
                  language
                }
                onUpdateUser={
                  handleUpdateUser
                }
              />
            );
            break;

          case 'my-registrations':
            accountSubView = (
              <MyRegistrations
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'change-pwd':
            accountSubView = (
              <ChangePassword
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'subscription':
            accountSubView = (
              <Subscription
                user={user}
                onUpdateUser={
                  handleUpdateUser
                }
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'payment-approval':
            accountSubView = (
              <PaymentApproval
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'permissions':
            accountSubView = (
              <Permissions
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'ui-settings':
            accountSubView = (
              <UISettings
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'champion-manager':
            accountSubView = (
              <ChampionManager
                darkMode={
                  darkMode
                }
                language={
                  language
                }
              />
            );
            break;

          case 'user-accounts':
            accountSubView = (
              <Suspense
                fallback={
                  <div className="p-8 text-center opacity-70">
                    {language === 'en' ? 'Loading...' : 'Đang tải...'}
                  </div>
                }
              >
                <UserAccountManager
                  darkMode={darkMode}
                  language={language}
                />
              </Suspense>
            );
            break;

          case 'system-competitions':
            accountSubView = (
              <Suspense
                fallback={
                  <div className="p-8 text-center opacity-70">
                    {language === 'en' ? 'Loading...' : 'Đang tải...'}
                  </div>
                }
              >
                <SystemCompetitionManager
                  darkMode={darkMode}
                  language={language}
                />
              </Suspense>
            );
            break;

          case 'tiktok-downloader':
            accountSubView = (
              <TikTokDownloader darkMode={darkMode} language={language} />
            );
            break;

          default:
            accountSubView = (
              <div
                className="
                  p-8
                  text-center
                  opacity-50
                "
              >
                Subtab Not Found
              </div>
            );
        }
      }

      activeMainView = (
        <AccountLayout
          activeTab={
            activeAccountTab
          }
          onTab={
            setActiveAccountTab
          }
          user={user}
          darkMode={
            darkMode
          }
          language={
            language
          }
        >
          <div
            key={
              activeAccountTab
            }
            style={{
              animation:
                'fadeUp .2s ease-out both',
            }}
          >
            {
              accountSubView
            }
          </div>
        </AccountLayout>
      );

      break;
    }

    default:
      activeMainView = (
        <div
          className="
            p-8
            text-center
            opacity-50
          "
        >
          Page Not Found
        </div>
      );
  }

  return (
    <Layout
      user={user}
      currentView={
        currentView
      }
      onNavigate={
        onNavigate
      }
      onLogout={
        onLogout
      }
      darkMode={
        darkMode
      }
      setDarkMode={
        setDarkMode
      }
      language={
        language
      }
      setLanguage={
        setLanguage
      }
    >
      <div
        key={
          currentView
        }
        style={{
          animation:
            'fadeUp .22s ease-out both',
        }}
      >
        {
          activeMainView
        }
      </div>

      <ChatWidget />
    </Layout>
  );
};

export default App;