/**
 * Hotspot question — click the correct region on an image.
 *   regions:       HotspotRegion[]  – clickable rects (coords % of image)
 *   correctAnswer: string           – correct region id
 *   userAnswer:    string           – picked region id
 */
import { Box, Typography } from '@mui/material';
import type { HotspotRegion } from '../../types';

interface Props {
  imageUrl?: string;
  regions: HotspotRegion[];
  correctRegionId: string;
  userAnswer: string | undefined;
  onChange: (answer: string) => void;
  disabled?: boolean;
}

export const HotspotQuestion = ({
  imageUrl,
  regions,
  correctRegionId,
  userAnswer,
  onChange,
  disabled,
}: Props) => {
  if (!imageUrl) {
    return (
      <Typography color="warning.main">
        This hotspot question has no image configured.
      </Typography>
    );
  }

  return (
    <Box>
      <Box sx={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
        <img
          src={imageUrl}
          alt="Hotspot"
          style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8 }}
        />
        {regions.map((r) => {
          const selected = userAnswer === r.id;
          const isCorrect = r.id === correctRegionId;
          // Review colouring: green on correct region, red on a wrong pick.
          const borderColor = disabled
            ? isCorrect
              ? 'success.main'
              : selected
                ? 'error.main'
                : 'transparent'
            : selected
              ? 'primary.main'
              : 'rgba(37,99,235,0.5)';
          return (
            <Box
              key={r.id}
              role="button"
              aria-label={r.label}
              onClick={() => !disabled && onChange(r.id)}
              sx={{
                position: 'absolute',
                left: `${r.x}%`,
                top: `${r.y}%`,
                width: `${r.w}%`,
                height: `${r.h}%`,
                border: '2px solid',
                borderColor,
                borderRadius: 1,
                bgcolor: selected ? 'rgba(37,99,235,0.18)' : 'transparent',
                cursor: disabled ? 'default' : 'pointer',
                transition: 'border-color 0.15s, background-color 0.15s',
                '&:hover': disabled ? {} : { bgcolor: 'rgba(37,99,235,0.12)' },
              }}
            />
          );
        })}
      </Box>
      {!disabled && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          Click the correct area on the image.
        </Typography>
      )}
    </Box>
  );
};
