import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { Link as RouterLink, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../theme/ThemeContext';
import { useApi } from '../../hooks/useApi';
import { activityService } from '../../services/resources';
import { formatDistanceToNow } from 'date-fns';

type Props = { onMenuClick: () => void };

const navItems = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/employees', label: 'Employees' },
  { to: '/departments', label: 'Departments' },
  { to: '/attendance', label: 'Attendance' },
  { to: '/leaves', label: 'Leave' },
  { to: '/reports', label: 'Reports' },
];

function TopNav() {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const hover = reducedMotion ? undefined : { y: -2 };
  const tap = reducedMotion ? undefined : { scale: 0.96 };

  return (
    <Box
      component="nav"
      aria-label="Primary navigation"
      sx={{ display: { xs: 'none', lg: 'block' }, alignSelf: 'stretch' }}
    >
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ height: '100%' }}>
        <LayoutGroup id="top-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              {({ isActive }) => {
                const active = item.to === '/dashboard' && pathname === '/' ? true : isActive;
                return (
                  <motion.div whileHover={hover} whileTap={tap} style={{ position: 'relative' }}>
                    <Typography
                      component="span"
                      variant="body2"
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'block',
                        px: 1.4,
                        py: 0.9,
                        borderRadius: 2,
                        fontWeight: active ? 700 : 600,
                        color: active ? 'primary.main' : 'text.secondary',
                        transition: 'color 160ms ease',
                      }}
                    >
                      {item.label}
                      {active && (
                        <motion.span
                          layoutId="top-nav-active-pill"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 8,
                            background: theme.palette.action.selected,
                            zIndex: -1,
                          }}
                          transition={
                            reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                        />
                      )}
                    </Typography>
                  </motion.div>
                );
              }}
            </NavLink>
          ))}
        </LayoutGroup>
      </Stack>
    </Box>
  );
}

export function Topbar({ onMenuClick }: Props) {
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  const [notificationAnchor, setNotificationAnchor] = useState<HTMLElement | null>(null);
  const { data: activities } = useApi(
    (signal) => activityService.list({ limit: 5 }).then((result) => {
      void signal;
      return result.items;
    }),
    [],
  );

  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('') || 'HR';
  const hover = reducedMotion ? undefined : { y: -2 };
  const tap = reducedMotion ? undefined : { scale: 0.96 };

  const signOut = async () => {
    setProfileAnchor(null);
    await logout();
    navigate('/');
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      color="inherit"
      sx={{ borderBottom: '1px solid', borderColor: 'divider', zIndex: (theme) => theme.zIndex.drawer + 1 }}
    >
      <Toolbar sx={{ minHeight: { xs: 64 }, gap: 1 }}>
        <IconButton aria-label="Open menu" onClick={onMenuClick} sx={{ display: { md: 'none' } }}>
          <MenuIcon />
        </IconButton>
        <TopNav />
        <Box flex={1} />
        <Tooltip title={mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}>
          <IconButton aria-label="Toggle theme" onClick={toggleMode}>
            {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
        </Tooltip>
        <Tooltip title="Notifications">
          <IconButton aria-label="Notifications" onClick={(event) => setNotificationAnchor(event.currentTarget)}>
            <Badge badgeContent={activities?.length ?? 0} color="error">
              <NotificationsNoneIcon />
            </Badge>
          </IconButton>
        </Tooltip>
        <Popover
          open={Boolean(notificationAnchor)}
          anchorEl={notificationAnchor}
          onClose={() => setNotificationAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{ sx: { width: 340, maxHeight: 420 } }}
        >
          <Box px={2} py={1.5}>
            <Typography fontWeight={700}>Recent activity</Typography>
          </Box>
          <Divider />
          <List dense sx={{ maxHeight: 340, overflowY: 'auto' }}>
            {(activities ?? []).length === 0 && (
              <ListItem>
                <ListItemText primary="No recent activity" />
              </ListItem>
            )}
            {(activities ?? []).map((activity) => (
              <ListItem key={activity.id} alignItems="flex-start">
                <ListItemText
                  primary={activity.description}
                  secondary={formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                  primaryTypographyProps={{ variant: 'body2' }}
                  secondaryTypographyProps={{ variant: 'caption' }}
                />
              </ListItem>
            ))}
          </List>
        </Popover>

        {user ? (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ ml: 0.5 }}>
            <Avatar
              src={user.photoUrl ?? undefined}
              alt={user.firstName ?? 'User'}
              sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 13 }}
            >
              {initials}
            </Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.2 }}>
              <Typography variant="body2" fontWeight={700}>
                {user.firstName ? `${user.firstName} ${user.lastName ?? ''}` : user.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.role.replaceAll('_', ' ')}
              </Typography>
            </Box>
            <IconButton aria-label="Account menu" onClick={(event) => setProfileAnchor(event.currentTarget)} size="small">
              <PersonOutlineIcon fontSize="small" />
            </IconButton>
            <Tooltip title="Sign out">
              <motion.div whileHover={hover} whileTap={tap}>
                <IconButton aria-label="Logout" onClick={() => void signOut()} size="small" color="primary">
                  <LogoutIcon fontSize="small" />
                </IconButton>
              </motion.div>
            </Tooltip>
          </Stack>
        ) : (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ ml: 0.5 }}>
            <motion.div whileHover={hover} whileTap={tap}>
              <Button
                component={RouterLink}
                to="/login"
                variant="text"
                color="primary"
                size="small"
                sx={{ whiteSpace: 'nowrap' }}
              >
                Sign In
              </Button>
            </motion.div>
            <motion.div whileHover={hover} whileTap={tap}>
              <Button
                component={RouterLink}
                to="/signup"
                variant="contained"
                color="primary"
                size="small"
                sx={{ whiteSpace: 'nowrap' }}
              >
                Sign Up
              </Button>
            </motion.div>
          </Stack>
        )}

        <Menu
          anchorEl={profileAnchor}
          open={Boolean(profileAnchor)}
          onClose={() => setProfileAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <MenuItem
            onClick={() => {
              setProfileAnchor(null);
              navigate('/profile');
            }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <PersonOutlineIcon fontSize="small" />
              <span>My profile</span>
            </Stack>
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => void signOut()}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <LogoutIcon fontSize="small" />
              <span>Sign out</span>
            </Stack>
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
