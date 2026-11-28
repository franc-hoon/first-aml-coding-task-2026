import { createTheme } from '@mui/material/styles';

const fontFamily =
  'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const theme = createTheme({
  palette: {
    primary: {
      light: '#e8f3ef',
      main: '#176b5b',
      dark: '#105647',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f4f7f5',
      paper: '#ffffff',
    },
    text: {
      primary: '#1e2b27',
      secondary: '#68756f',
    },
    divider: '#e2e9e5',
    success: {
      main: '#247451',
    },
    error: {
      main: '#b33f3f',
    },
  },
  typography: {
    fontFamily,
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.035em',
    },
    body1: {
      lineHeight: 1.55,
    },
    button: {
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          paddingInline: 16,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
        contained: {
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          backgroundColor: '#ffffff',
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          height: '1.25rem',
          boxSizing: 'border-box',
          marginTop: 4,
          lineHeight: '1.25rem',
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: 2,
          '@media (max-width: 599.95px)': {
            height: '2.5rem',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: {
          borderColor: '#e2e9e5',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: '#e7ede9',
          padding: '15px 20px',
        },
        head: {
          backgroundColor: '#f7faf8',
          color: '#68756f',
          fontSize: '0.72rem',
          fontWeight: 700,
          letterSpacing: '0.055em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&.MuiTableRow-hover:hover': {
            backgroundColor: '#f6faf8',
          },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        root: {
          borderTop: '1px solid #e7ede9',
        },
        toolbar: {
          minHeight: 56,
          paddingInline: 20,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          boxShadow: '0 24px 64px rgba(20, 42, 33, 0.18)',
        },
      },
    },
  },
});
