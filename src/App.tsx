import { Container, CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container component="main" sx={{ py: 4 }}>
        <h1>Horses &amp; ponies</h1>
      </Container>
    </ThemeProvider>
  );
}

export default App;
