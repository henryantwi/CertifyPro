import '@mui/material/Typography';
import '@mui/material/Stack';

declare module '@mui/material/Typography' {
  interface TypographyOwnProps {
    fontWeight?: string | number;
    mb?: number | string;
    mt?: number | string;
    mx?: number | string;
    my?: number | string;
    mr?: number | string;
    ml?: number | string;
    p?: number | string;
    px?: number | string;
    py?: number | string;
    pt?: number | string;
    pb?: number | string;
  }
}

declare module '@mui/material/Stack' {
  interface StackOwnProps {
    justifyContent?: string;
    alignItems?: string;
  }
}
