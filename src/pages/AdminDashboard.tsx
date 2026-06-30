import { Box, Button, Typography, Paper, Alert, AlertTitle, Stack, CircularProgress } from '@mui/material';
import { Upload, Download, CheckCircle, Error as ErrorIcon } from '@mui/icons-material';
import { useState, useRef } from 'react';
import { z } from 'zod';
import { db } from '../firebase/config';
import { doc, setDoc, writeBatch, collection } from 'firebase/firestore';

const questionSchema = z.object({
  id: z.string().min(1, "Question ID is required"),
  type: z.enum([
    'single-choice',
    'multiple-choice',
    'true-false',
    'fill-blank',
    'drag-drop',
    'matching',
    'hotspot',
    'case-study',
    'code-snippet',
  ]),
  content: z.string().min(1, "Question content is required"),
  options: z.any().optional(),
  correctAnswer: z.any(),
  explanation: z.string().min(1, "Explanation is required"),
  imageUrl: z.string().url().optional(),
});

const sectionSchema = z.object({
  id: z.string().min(1, "Section ID is required"),
  title: z.string().min(1, "Section title is required"),
  order: z.number(),
  questions: z.array(questionSchema),
});

const certificationSchema = z.object({
  id: z.string().min(1, "Certification ID is required"),
  provider: z.string().min(1, "Provider is required (e.g. AWS, Microsoft)"),
  title: z.string().min(1, "Certification title is required"),
  description: z.string().min(1, "Description is required"),
  imageUrl: z.string().url().optional(),
  sections: z.array(sectionSchema),
});

const exampleTemplate = {
  id: "aws-saa-c03",
  provider: "AWS",
  title: "AWS Certified Solutions Architect - Associate",
  description: "Validate your expertise in designing distributed systems on AWS.",
  imageUrl: "https://example.com/aws-badge.png",
  sections: [
    {
      id: "sec-1",
      title: "Design Secure Architectures",
      order: 1,
      questions: [
        {
          id: "q-1",
          type: "single-choice",
          content: "A company needs to store its data in Amazon S3. The data is rarely accessed but must be retrieved immediately when needed. Which storage class is most cost-effective?",
          options: ["S3 Standard", "S3 Intelligent-Tiering", "S3 Standard-IA", "S3 Glacier Flexible Retrieval"],
          correctAnswer: "S3 Standard-IA",
          explanation: "S3 Standard-IA (Infrequent Access) is designed for data that is accessed less frequently but requires rapid access when needed. It offers lower storage costs than S3 Standard."
        },
        {
          id: "q-2",
          type: "multiple-choice",
          content: "Which of the following are AWS managed database services? (Select TWO)",
          options: ["Amazon RDS", "Amazon EC2", "Amazon DynamoDB", "AWS Lambda", "Amazon EMR"],
          correctAnswer: ["Amazon RDS", "Amazon DynamoDB"],
          explanation: "Amazon RDS is a managed relational database service and Amazon DynamoDB is a managed NoSQL database service. EC2, Lambda, and EMR are compute services."
        },
        {
          id: "q-3",
          type: "drag-drop",
          content: "Arrange the following steps in the correct order for setting up a highly available web application on AWS.",
          options: [
            "Create an Application Load Balancer",
            "Launch EC2 instances in multiple Availability Zones",
            "Set up Route 53 health checks and DNS failover",
            "Configure Auto Scaling group with health checks",
            "Register EC2 instances as targets in the Load Balancer"
          ],
          correctAnswer: [
            "Launch EC2 instances in multiple Availability Zones",
            "Create an Application Load Balancer",
            "Register EC2 instances as targets in the Load Balancer",
            "Configure Auto Scaling group with health checks",
            "Set up Route 53 health checks and DNS failover"
          ],
          explanation: "The correct sequence is: (1) launch instances across AZs for redundancy, (2) create the ALB to distribute traffic, (3) register instances as targets, (4) add Auto Scaling for elasticity, and (5) configure Route 53 for DNS-level failover."
        }
      ]
    }
  ]
};

export const AdminDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exampleTemplate, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "certification_template.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      
      const result = certificationSchema.safeParse(json);
      
      if (!result.success) {
        const errors = result.error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
        throw new Error(`Validation Error: ${errors}`);
      }

      const certData = result.data;
      
      const batch = writeBatch(db);
      
      // Save certification metadata
      const certRef = doc(db, 'certifications', certData.id);
      batch.set(certRef, {
        id: certData.id,
        provider: certData.provider,
        title: certData.title,
        description: certData.description,
        imageUrl: certData.imageUrl || null,
        isPublished: true,
      });

      let totalQuestions = 0;

      // Save sections and questions
      certData.sections.forEach(section => {
        const sectionRef = doc(db, 'sections', section.id);
        batch.set(sectionRef, {
          id: section.id,
          certificationId: certData.id,
          title: section.title,
          order: section.order,
        });

        section.questions.forEach(question => {
          totalQuestions++;
          const questionRef = doc(collection(db, 'questions'));
          batch.set(questionRef, {
            id: question.id, // we might want to use the doc id, but let's keep it if provided
            certificationId: certData.id,
            sectionId: section.id,
            type: question.type,
            content: question.content,
            options: question.options || null,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            imageUrl: question.imageUrl || null,
          });
        });
      });

      await batch.commit();
      setSuccess(`Successfully imported ${certData.title} with ${certData.sections.length} sections and ${totalQuestions} questions.`);
    } catch (err: any) {
      setError(err.message || 'Failed to parse JSON');
    } finally {
      setLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>Admin Portal</Typography>
      <Typography color="text.secondary" mb={4}>
        Manage certifications and question banks.
      </Typography>

      <Paper sx={{ p: 4 }}>
        <Typography variant="h6" fontWeight="bold" mb={2}>Import Certification (JSON)</Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            <AlertTitle>Import Error</AlertTitle>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            <AlertTitle>Success</AlertTitle>
            {success}
          </Alert>
        )}

        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <input
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <Button
            variant="contained"
            color="primary"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Upload />}
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            Upload JSON
          </Button>

          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={handleDownloadTemplate}
          >
            Download Template
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};
