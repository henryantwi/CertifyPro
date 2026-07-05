import { Outlet, useNavigate, useLocation, Link as RouterLink } from 'react-router';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Menu,
  MenuItem,
  Tooltip,
  useMediaQuery,
  Link,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  School,
  Bookmarks as BookmarksIcon,
  BarChart,
  Settings as SettingsIcon,
  AdminPanelSettings,
  Logout,
  Login as LoginIcon,
  LightMode,
  DarkMode,
  SettingsBrightness,
  Person,
} from '@mui/icons-material';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '../../store/useStore';
import { useAuth } from '../../firebase/auth';
import { auth } from '../../firebase/config';
import { signOut } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { useTheme } from '@mui/material/styles';

const DRAWER_WIDTH = 264;

const ROUTE_TITLES: Array<{ match: RegExp; title: string }> = [
  { match: /^\/dashboard/, title: 'Dashboard' },
  { match: /^\/catalog\/[^/]+/, title: 'Certification' },
  { match: /^\/catalog/, title: 'Catalog' },
  { match: /^\/analytics/, title: 'Analytics' },
  { match: /^\/bookmarks/, title: 'Bookmarks' },
  { match: /^\/settings/, title: 'Settings' },
  { match: /^\/profile/, title: 'Profile' },
  { match: /^\/admin/, title: 'Admin Portal' },
  { match: /^\/exam\/[^/]+/, title: 'Exam' },
];

const resolvePageTitle = (pathname: string): string => {
  const match = ROUTE_TITLES.find((r) => r.match.test(pathname));
  return match?.title ?? 'CertifyPro';
};

export const AppLayout = ({ children }: { children?: React.ReactNode }) => {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);

  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up('md'), {
    noSsr: true,
    defaultMatches: false,
  });

  const [userAnchor, setUserAnchor] = useState<null | HTMLElement>(null);
  const [profileAnchor, setProfileAnchor] = useState<null | HTMLElement>(null);
  const [themeAnchor, setThemeAnchor] = useState<null | HTMLElement>(null);

  // Auto-close sidebar when navigating on mobile, default-open on desktop
  useEffect(() => {
    if (!isMdUp) setSidebarOpen(false);
    else setSidebarOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMdUp]);

  useEffect(() => {
    if (!isMdUp) setSidebarOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // MUI can leave body overflow locked after the mobile drawer closes on first paint.
  useEffect(() => {
    if (!isMdUp && !sidebarOpen) {
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
    }
  }, [isMdUp, sidebarOpen]);

  const handleUserMenu = (e: React.MouseEvent<HTMLElement>) =>
    setUserAnchor(e.currentTarget);
  const handleProfileMenu = (e: React.MouseEvent<HTMLElement>) =>
    setProfileAnchor(e.currentTarget);
  const handleThemeMenu = (e: React.MouseEvent<HTMLElement>) =>
    setThemeAnchor(e.currentTarget);

  const closeAll = () => {
    setUserAnchor(null);
    setProfileAnchor(null);
    setThemeAnchor(null);
  };

  const handleLogout = async () => {
    await signOut(auth);
    closeAll();
    navigate('/');
  };

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
    { text: 'Certifications', icon: <School />, path: '/catalog' },
    { text: 'Analytics', icon: <BarChart />, path: '/analytics' },
    { text: 'Bookmarks', icon: <BookmarksIcon />, path: '/bookmarks' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
  ];
  if (isAdmin) {
    menuItems.push({
      text: 'Admin Portal',
      icon: <AdminPanelSettings />,
      path: '/admin',
    });
  }

  const pageTitle = resolvePageTitle(location.pathname);

  const themeIcon =
    themeMode === 'light' ? (
      <LightMode />
    ) : themeMode === 'dark' ? (
      <DarkMode />
    ) : (
      <SettingsBrightness />
    );

  const renderUserMenuItems = (closeFn: () => void) => [
    <MenuItem
      key="profile"
      onClick={() => {
        closeFn();
        navigate('/profile');
      }}
    >
      <ListItemIcon>
        <Person fontSize="small" />
      </ListItemIcon>
      Profile
    </MenuItem>,
    <MenuItem
      key="settings"
      onClick={() => {
        closeFn();
        navigate('/settings');
      }}
    >
      <ListItemIcon>
        <SettingsIcon fontSize="small" />
      </ListItemIcon>
      Settings
    </MenuItem>,
    <Divider key="divider" />,
    <MenuItem key="logout" onClick={handleLogout}>
      <ListItemIcon>
        <Logout fontSize="small" />
      </ListItemIcon>
      Sign out
    </MenuItem>,
  ];

  const drawerContent = (
    <>
      <Toolbar />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          py: 2,
        }}
      >
        <List sx={{ flexGrow: 1 }}>
          {menuItems.map((item) => {
            const selected =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
            return (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  selected={selected}
                  onClick={() => navigate(item.path)}
                  sx={{
                    mx: 1,
                    borderRadius: 1,
                    mb: 0.5,
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.contrastText',
                      },
                      '&:hover': { bgcolor: 'primary.dark' },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 40,
                      color: selected ? 'primary.contrastText' : 'text.secondary',
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography sx={{ fontWeight: selected ? 600 : 500 }}>
                        {item.text}
                      </Typography>
                    }
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>

        <Divider sx={{ mx: 1, mb: 1 }} />
        {user ? (
          <Box sx={{ px: 1.5 }}>
            <ListItemButton
              onClick={handleProfileMenu}
              sx={{ borderRadius: 1.5, py: 1 }}
            >
              <Avatar
                src={user.photoURL || ''}
                alt={user.displayName || 'User'}
                sx={{ width: 36, height: 36, mr: 1.5 }}
              />
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography
                  variant="body2"
                  noWrap
                  sx={{ fontWeight: 600 }}
                >
                  {user.displayName || 'User'}
                </Typography>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ color: 'text.secondary', display: 'block' }}
                >
                  {user.email}
                </Typography>
              </Box>
            </ListItemButton>
          </Box>
        ) : (
          <Box sx={{ px: 1.5 }}>
            <ListItemButton
              onClick={() => navigate('/login')}
              sx={{ borderRadius: 1.5, py: 1 }}
            >
              <ListItemIcon>
                <LoginIcon />
              </ListItemIcon>
              <ListItemText primary="Sign in" />
            </ListItemButton>
          </Box>
        )}
      </Box>
    </>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: (t) => t.zIndex.drawer + 1,
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            aria-label="open drawer"
            edge="start"
            onClick={toggleSidebar}
            sx={{ mr: 0.5 }}
          >
            <MenuIcon />
          </IconButton>
          <Link
            component={RouterLink}
            to="/"
            underline="none"
            aria-label="CertifyPro home"
            sx={{
              display: { xs: 'none', sm: 'block' },
              mr: 2,
              color: 'primary.main',
              fontWeight: 700,
              fontSize: '1.25rem',
              lineHeight: 1.6,
              '&:hover': {
                color: 'primary.dark',
              },
            }}
          >
            CertifyPro
          </Link>
          <Typography
            variant="subtitle1"
            noWrap
            sx={{
              flexGrow: 1,
              fontWeight: 600,
              color: 'text.secondary',
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {pageTitle}
          </Typography>

          <Tooltip
            title={`Theme: ${themeMode.charAt(0).toUpperCase() + themeMode.slice(1)}`}
          >
            <IconButton onClick={handleThemeMenu} aria-label="theme">
              {themeIcon}
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={themeAnchor}
            open={Boolean(themeAnchor)}
            onClose={closeAll}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem
              selected={themeMode === 'light'}
              onClick={() => {
                setThemeMode('light');
                closeAll();
              }}
            >
              <ListItemIcon>
                <LightMode fontSize="small" />
              </ListItemIcon>
              Light
            </MenuItem>
            <MenuItem
              selected={themeMode === 'dark'}
              onClick={() => {
                setThemeMode('dark');
                closeAll();
              }}
            >
              <ListItemIcon>
                <DarkMode fontSize="small" />
              </ListItemIcon>
              Dark
            </MenuItem>
            <MenuItem
              selected={themeMode === 'system'}
              onClick={() => {
                setThemeMode('system');
                closeAll();
              }}
            >
              <ListItemIcon>
                <SettingsBrightness fontSize="small" />
              </ListItemIcon>
              System
            </MenuItem>
          </Menu>

          {user ? (
            <>
              <Tooltip title={user.displayName || 'Account'}>
                <IconButton onClick={handleUserMenu} sx={{ p: 0, ml: 0.5 }}>
                  <Avatar
                    alt={user.displayName || 'User'}
                    src={user.photoURL || ''}
                    sx={{ width: 36, height: 36 }}
                  />
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={userAnchor}
                open={Boolean(userAnchor)}
                onClose={closeAll}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                {renderUserMenuItems(closeAll)}
              </Menu>
              <Menu
                anchorEl={profileAnchor}
                open={Boolean(profileAnchor)}
                onClose={closeAll}
                transformOrigin={{ horizontal: 'left', vertical: 'bottom' }}
                anchorOrigin={{ horizontal: 'left', vertical: 'top' }}
              >
                {renderUserMenuItems(closeAll)}
              </Menu>
            </>
          ) : (
            <IconButton onClick={() => navigate('/login')}>
              <LoginIcon />
            </IconButton>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isMdUp ? 'persistent' : 'temporary'}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isMdUp && sidebarOpen ? DRAWER_WIDTH : 0,
          flexShrink: 0,
          transition: 'width 0.2s',
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            backgroundImage: 'none',
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: {
            xs: '100%',
            md: `calc(100% - ${sidebarOpen ? DRAWER_WIDTH : 0}px)`,
          },
          maxWidth: '100%',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          transition: 'width 0.2s',
          mt: 8,
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {children || <Outlet />}
          </motion.div>
        </AnimatePresence>
      </Box>
    </Box>
  );
};
