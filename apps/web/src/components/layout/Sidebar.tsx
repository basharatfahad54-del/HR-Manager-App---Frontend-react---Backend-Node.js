import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

export const DRAWER_WIDTH = 256;

type NavItem = { to: string; label: string; icon: ReactNode };

const items: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon /> },
  { to: '/employees', label: 'Employees', icon: <PeopleOutlineIcon /> },
  { to: '/departments', label: 'Departments', icon: <AccountTreeOutlinedIcon /> },
  { to: '/attendance', label: 'Attendance', icon: <FactCheckOutlinedIcon /> },
  { to: '/leaves', label: 'Leave management', icon: <EventNoteOutlinedIcon /> },
  { to: '/reports', label: 'Reports', icon: <AssessmentOutlinedIcon /> },
  { to: '/attendance#check-in', label: 'Check in / out', icon: <LoginOutlinedIcon /> },
  { to: '/profile', label: 'My profile', icon: <PersonOutlineIcon /> },
];

type Props = { mobileOpen: boolean; onClose: () => void };

export function Sidebar({ mobileOpen, onClose }: Props) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const hover = reducedMotion ? undefined : { y: -2 };
  const tap = reducedMotion ? undefined : { scale: 0.98 };

  const content = (instance: 'mobile' | 'desktop') => (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: theme.palette.background.paper }}>
      <Stack direction="row" alignItems="center" spacing={1.5} px={2.5} py={2.5}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            bgcolor: 'primary.main',
            color: 'common.white',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
          }}
        >
          HR
        </Box>
        <Box>
          <Typography fontWeight={800} lineHeight={1.2}>HR Manager</Typography>
          <Typography variant="caption" color="text.secondary">Enterprise HRMS</Typography>
        </Box>
      </Stack>
      <Divider />
      <List sx={{ px: 1.5, py: 1 }}>
        <LayoutGroup id={`sidebar-nav-${instance}`}>
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={onClose} style={{ textDecoration: 'none' }}>
              {({ isActive }) => {
                const active = item.to === '/dashboard' && pathname === '/' ? true : isActive;
                return (
                  <motion.div whileHover={hover} whileTap={tap}>
                    <ListItemButton
                      selected={active}
                      sx={{
                        position: 'relative',
                        borderRadius: 2,
                        mb: 0.5,
                        overflow: 'hidden',
                        color: active ? 'primary.main' : 'text.primary',
                        transition: 'color 160ms ease',
                        '& .MuiListItemIcon-root': { color: active ? 'primary.main' : 'inherit' },
                      }}
                    >
                      {active && (
                        <motion.div
                          layoutId={`sidebar-active-pill-${instance}`}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 10,
                            background: theme.palette.action.selected,
                            zIndex: 0,
                          }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                        />
                      )}
                      <ListItemIcon sx={{ minWidth: 38, zIndex: 1 }}>{item.icon}</ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 700 : 600, zIndex: 1 }}
                      />
                    </ListItemButton>
                  </motion.div>
                );
              }}
            </NavLink>
          ))}
        </LayoutGroup>
      </List>
      <Box flex={1} />
      <Divider />
      <Box px={2.5} py={2}>
        <Typography variant="caption" color="text.secondary">© {new Date().getFullYear()} HR Manager</Typography>
      </Box>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        {content('mobile')}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRight: '1px solid rgba(148,163,184,.2)' },
        }}
        open
      >
        {content('desktop')}
      </Drawer>
    </Box>
  );
}
