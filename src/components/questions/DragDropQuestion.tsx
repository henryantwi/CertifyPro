/**
 * Drag-and-drop ordering question.
 *
 * Question shape:
 *   options:       string[]   – the items to order (shown shuffled when interactive)
 *   correctAnswer: string[]   – items in the correct final order
 *
 * userAnswer is stored as string[] (the current order chosen by the user).
 */
import { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Box, Typography, Chip, Button, Stack } from '@mui/material';
import { DragIndicator, CheckCircle, Cancel, SwapVert, Restore } from '@mui/icons-material';

interface Props {
  options: string[];
  correctAnswer: string[];
  userAnswer: string[] | undefined;
  onChange: (answer: string[]) => void;
  disabled?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const DragDropQuestion = ({
  options,
  correctAnswer,
  userAnswer,
  onChange,
  disabled,
}: Props) => {
  const [initialShuffled] = useState<string[]>(() => shuffle(options));
  const [items, setItems] = useState<string[]>(() =>
    userAnswer && userAnswer.length > 0 ? userAnswer : initialShuffled,
  );

  useEffect(() => {
    if (userAnswer && userAnswer.length > 0) {
      setItems(userAnswer);
    }
  }, [userAnswer]);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination || disabled) return;
    const reordered = [...items];
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);
    setItems(reordered);
    onChange(reordered);
  };

  const handleReset = () => {
    setItems(initialShuffled);
    onChange(initialShuffled);
  };

  const isReviewMode = disabled && userAnswer && userAnswer.length > 0;

  return (
    <Box>
      {/* Instructions */}
      {!disabled && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 1.5,
          }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <SwapVert sx={{ fontSize: 18 }} />
            Drag items to reorder them inside the box below.
          </Typography>
          <Button
            size="small"
            startIcon={<Restore />}
            onClick={handleReset}
            sx={{ textTransform: 'none' }}
          >
            Reset
          </Button>
        </Box>
      )}

      {/* The drop zone box */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="drag-drop-list">
          {(provided, snapshot) => (
            <Box
              ref={provided.innerRef}
              {...provided.droppableProps}
              sx={{
                position: 'relative',
                borderRadius: 2,
                border: '2px dashed',
                borderColor: snapshot.isDraggingOver
                  ? 'primary.main'
                  : disabled
                  ? 'divider'
                  : 'primary.light',
                bgcolor: snapshot.isDraggingOver
                  ? 'action.selected'
                  : disabled
                  ? 'transparent'
                  : 'action.hover',
                p: { xs: 1.5, sm: 2 },
                transition: 'border-color 0.2s, background-color 0.2s',
                minHeight: 120,
              }}
            >
              {/* Box label */}
              {!disabled && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: -10,
                    left: 16,
                    px: 1,
                    bgcolor: 'background.default',
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 'bold',
                      color: snapshot.isDraggingOver ? 'primary.main' : 'text.secondary',
                      letterSpacing: 0.5,
                      textTransform: 'uppercase',
                    }}
                  >
                    Your Answer Order
                  </Typography>
                </Box>
              )}

              {/* Stacked draggable items separated by drop-line dividers */}
              <Stack spacing={1}>
                {items.map((item, index) => {
                  const isCorrectPos = isReviewMode && correctAnswer[index] === item;
                  const isWrongPos = isReviewMode && correctAnswer[index] !== item;

                  return (
                    <Draggable
                      key={item}
                      draggableId={item}
                      index={index}
                      isDragDisabled={!!disabled}
                    >
                      {(prov, snap) => (
                        <Box
                          ref={prov.innerRef}
                          {...prov.draggableProps}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            p: 1.5,
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: isCorrectPos
                              ? 'success.main'
                              : isWrongPos
                              ? 'error.main'
                              : snap.isDragging
                              ? 'primary.main'
                              : 'divider',
                            bgcolor: (t) =>
                              isCorrectPos
                                ? t.palette.mode === 'dark'
                                  ? 'rgba(34,197,94,0.18)'
                                  : 'rgba(34,197,94,0.12)'
                                : isWrongPos
                                  ? t.palette.mode === 'dark'
                                    ? 'rgba(239,68,68,0.18)'
                                    : 'rgba(239,68,68,0.12)'
                                  : t.palette.background.paper,
                            boxShadow: snap.isDragging
                              ? '0 8px 20px rgba(37, 99, 235, 0.25)'
                              : '0 1px 2px rgba(0,0,0,0.04)',
                            transform: snap.isDragging ? 'scale(1.01)' : 'none',
                            transition:
                              'border-color 0.15s, background-color 0.15s, box-shadow 0.15s, transform 0.1s',
                            userSelect: 'none',
                          }}
                        >
                          {/* Drag handle */}
                          <Box
                            {...prov.dragHandleProps}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 28,
                              height: 28,
                              borderRadius: 1,
                              color: disabled ? 'transparent' : 'text.secondary',
                              cursor: disabled ? 'default' : 'grab',
                              flexShrink: 0,
                              '&:hover': {
                                bgcolor: disabled ? 'transparent' : 'action.hover',
                              },
                              '&:active': {
                                cursor: disabled ? 'default' : 'grabbing',
                              },
                            }}
                          >
                            <DragIndicator fontSize="small" />
                          </Box>

                          {/* Position badge */}
                          <Chip
                            label={index + 1}
                            size="small"
                            color={
                              isCorrectPos
                                ? 'success'
                                : isWrongPos
                                ? 'error'
                                : 'primary'
                            }
                            variant={isReviewMode ? 'filled' : 'outlined'}
                            sx={{
                              minWidth: 32,
                              fontWeight: 'bold',
                              flexShrink: 0,
                            }}
                          />

                          {/* Item text */}
                          <Typography variant="body2" sx={{ flexGrow: 1 }}>
                            {item}
                          </Typography>

                          {/* Review indicator */}
                          {isReviewMode &&
                            (isCorrectPos ? (
                              <CheckCircle
                                fontSize="small"
                                sx={{ color: 'success.main', flexShrink: 0 }}
                              />
                            ) : (
                              <Cancel
                                fontSize="small"
                                sx={{ color: 'error.main', flexShrink: 0 }}
                              />
                            ))}
                        </Box>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </Stack>

              {/* Empty-zone hint */}
              {items.length === 0 && (
                <Typography
                  variant="body2"
                  color="text.disabled"
                  sx={{ textAlign: 'center', py: 4 }}
                >
                  Drop items here
                </Typography>
              )}
            </Box>
          )}
        </Droppable>
      </DragDropContext>

      {/* Correct-order hint in review mode */}
      {isReviewMode && (
        <Box
          sx={{
            mt: 2,
            p: 2,
            borderRadius: 1,
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mb: 1 }}>
            Correct order:
          </Typography>
          <Stack spacing={0.5}>
            {correctAnswer.map((item, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Chip label={i + 1} size="small" color="success" sx={{ minWidth: 28 }} />
                <Typography variant="body2">{item}</Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
};
