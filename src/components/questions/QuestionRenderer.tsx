import { Box, Typography, Radio, RadioGroup, FormControlLabel, FormControl, Checkbox, FormGroup } from '@mui/material';
import { Question } from '../../types';
import Markdown from 'react-markdown';
import { DragDropQuestion } from './DragDropQuestion';
import { FillBlankQuestion } from './FillBlankQuestion';
import { MatchingQuestion } from './MatchingQuestion';
import { HotspotQuestion } from './HotspotQuestion';
import { CaseStudyQuestion } from './CaseStudyQuestion';
import { markdownBodySx, choiceLabelSx } from './markdownStyles';

interface Props {
  question: Question;
  userAnswer: any;
  onChange: (answer: any) => void;
  disabled?: boolean;
}

export const QuestionRenderer = ({ question, userAnswer, onChange, disabled }: Props) => {
  const renderContent = () => {
    switch (question.type) {
      case 'single-choice':
      case 'true-false':
      case 'code-snippet':
        return (
          <FormControl component="fieldset" disabled={disabled}>
            <RadioGroup
              value={userAnswer || ''}
              onChange={(e) => onChange(e.target.value)}
            >
              {(question.options || []).map((opt: string, i: number) => (
                <FormControlLabel
                  key={i}
                  value={opt}
                  control={<Radio />}
                  label={opt}
                  sx={{
                    ...choiceLabelSx,
                    border: '1px solid',
                    borderColor: userAnswer === opt ? 'primary.main' : 'divider',
                    borderRadius: 1,
                    bgcolor: userAnswer === opt ? 'action.selected' : 'transparent',
                  }}
                />
              ))}
            </RadioGroup>
          </FormControl>
        );
      
      case 'multiple-choice': {
        const selectedOptions = Array.isArray(userAnswer) ? userAnswer : [];
        const handleCheckboxChange = (opt: string) => {
          if (selectedOptions.includes(opt)) {
            onChange(selectedOptions.filter(o => o !== opt));
          } else {
            onChange([...selectedOptions, opt]);
          }
        };

        return (
          <FormControl component="fieldset" disabled={disabled}>
            <FormGroup>
              {(question.options || []).map((opt: string, i: number) => (
                <FormControlLabel
                  key={i}
                  control={
                    <Checkbox
                      checked={selectedOptions.includes(opt)}
                      onChange={() => handleCheckboxChange(opt)}
                    />
                  }
                  label={opt}
                  sx={{
                    ...choiceLabelSx,
                    border: '1px solid',
                    borderColor: selectedOptions.includes(opt) ? 'primary.main' : 'divider',
                    borderRadius: 1,
                    bgcolor: selectedOptions.includes(opt) ? 'action.selected' : 'transparent',
                  }}
                />
              ))}
            </FormGroup>
          </FormControl>
        );
      }

      case 'drag-drop':
        return (
          <DragDropQuestion
            options={Array.isArray(question.options) ? question.options : []}
            correctAnswer={Array.isArray(question.correctAnswer) ? question.correctAnswer : []}
            userAnswer={Array.isArray(userAnswer) ? userAnswer : undefined}
            onChange={onChange}
            disabled={disabled}
          />
        );

      case 'fill-blank':
        return (
          <FillBlankQuestion
            question={question}
            userAnswer={typeof userAnswer === 'string' ? userAnswer : undefined}
            onChange={onChange}
            disabled={disabled}
          />
        );

      case 'matching':
        return (
          <MatchingQuestion
            pairs={question.pairs ?? []}
            userAnswer={userAnswer && typeof userAnswer === 'object' ? userAnswer : undefined}
            onChange={onChange}
            disabled={disabled}
          />
        );

      case 'hotspot':
        return (
          <HotspotQuestion
            imageUrl={question.imageUrl}
            regions={question.regions ?? []}
            correctRegionId={typeof question.correctAnswer === 'string' ? question.correctAnswer : ''}
            userAnswer={typeof userAnswer === 'string' ? userAnswer : undefined}
            onChange={onChange}
            disabled={disabled}
          />
        );

      case 'case-study':
        return (
          <CaseStudyQuestion
            subQuestions={question.subQuestions ?? []}
            userAnswer={userAnswer && typeof userAnswer === 'object' ? userAnswer : undefined}
            onChange={onChange}
            disabled={disabled}
          />
        );

      default:
        return (
          <Typography color="warning.main">
            Question type '{question.type}' rendering is not fully implemented yet in this preview.
          </Typography>
        );
    }
  };

  return (
    <Box sx={{ maxWidth: '100%', overflow: 'hidden' }}>
      <Box className="markdown-body" sx={{ mb: 4, typography: 'body1', fontSize: '1.1rem', ...markdownBodySx }}>
        <Markdown>{question.content}</Markdown>
      </Box>
      {question.imageUrl && question.type !== 'hotspot' && (
        <Box sx={{ mb: 4, maxWidth: '100%', overflow: 'hidden', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
          <img src={question.imageUrl} alt="Question Diagram" style={{ width: '100%', height: 'auto', display: 'block' }} />
        </Box>
      )}
      {renderContent()}
    </Box>
  );
};
