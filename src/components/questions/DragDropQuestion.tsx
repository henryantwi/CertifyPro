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
import { Box, Typography, Chip } from '@mui/material';
import { DragIndicator, CheckCircle, Cancel } from '@mui/icons-material';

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
  // initialise with userAnswer if it exists, otherwise shuffle the options
  const [items, setItems] = useState<string[]>(() =>
    userAnswer && userAnswer.length > 0 ? userAnswer : shuffle(options),
  );

  // keep in sync when disabled review mode replays the stored answer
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

  const isReviewMode = disabled && userAnswer && userAnswer.length > 0;

  return (
    <Box>
      {!disabled && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Drag the items into the correct order by grabbing the{' '}
          <DragIndicator sx={{ fontSize: 14, verticalAlign: 'middle' }} /> handle.
        </Typography>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="drag-drop-list">
          {(provided, snapshot) => (
            <Box
              ref={provided.innerRef}
              {...provided.droppableProps}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                p: 1,
                borderRadius: 2,
                bgcolor: snapshot.isDraggingOver ? 'primary.50' : 'transparent',
                transition: 'background-color 0.15s ease',
                minHeight: 48,
              }}
            >
              {items.map((item, index) => {
                const isCorrectPos =
                  isReviewMode && correctAnswer[index] === item;
                const isWrongPos =
                  isReviewMode && correctAnswer[index] !== item;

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
                          bgcolor: isCorrectPos
                            ? 'success.50'
                            : isWrongPos
                            ? 'error.50'
                            : snap.isDragging
                            ? 'primary.50'
                            : 'background.paper',
                          boxShadow: snap.isDragging
                            ? '0 4px 12px rgba(0,0,0,0.15)'
                            : 'none',
                          transition: 'border-color 0.15s, background-color 0.15s',
                          cursor: disabled ? 'default' : 'grab',
                          userSelect: 'none',
                        }}
                      >
                        {/* Drag handle */}
                        <Box
                          {...prov.dragHandleProps}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            color: disabled ? 'transparent' : 'text.disabled',
                            cursor: disabled ? 'default' : 'grab',
                            flexShrink: 0,
                          }}
                        >
                          <DragIndicator fontSize="small" />
                        </Box>

                        {/* Position badge */}
                        <Chip
                          label={index + 1}
                          size="small"
                          variant="outlined"
                          sx={{ minWidth: 32, fontWeight: 'bold', flexShrink: 0 }}
                        />

                        {/* Item text */}
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          {item}
                        </Typography>

                        {/* Review indicator */}
                        {isReviewMode && (
                          isCorrectPos ? (
                            <CheckCircle fontSize="small" sx={{ color: 'success.main', flexShrink: 0 }} />
                          ) : (
                            <Cancel fontSize="small" sx={{ color: 'error.main', flexShrink: 0 }} />
                          )
                        )}
                      </Box>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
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
            bgcolor: 'grey.50',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mb: 0.5 }}>
            Correct order:
          </Typography>
          {correctAnswer.map((item, i) => (
            <Typography key={i} variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
              <Chip label={i + 1} size="small" sx={{ minWidth: 28 }} />
              {item}
            </Typography>
          ))}
        </Box>
      )}
    </Box>
  );
};
