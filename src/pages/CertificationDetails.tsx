import { Box, Typography, Button, Paper, CircularProgress, Stack, Divider, List, ListItem, ListItemText, ListItemIcon } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Certification, Section } from '../types';
import { useParams, useNavigate } from 'react-router';
import { PlayArrow, Assessment, CheckCircle } from '@mui/icons-material';

export const CertificationDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: cert, isLoading: certLoading } = useQuery({
    queryKey: ['certification', id],
    queryFn: async () => {
      if (!id) return null;
      if (id === 'demo') {
        return {
          id: 'demo',
          provider: 'AWS',
          title: 'AWS Certified Solutions Architect - Associate (Demo)',
          description: 'Validate your expertise in designing distributed systems on AWS. This is a demo certification.',
          sections: [],
          imageUrl: '',
          isPublished: true
        } as Certification;
      }
      const docRef = doc(db, 'certifications', id);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Certification : null;
    }
  });

  const { data: sections, isLoading: sectionsLoading } = useQuery({
    queryKey: ['sections', id],
    queryFn: async () => {
      if (!id) return [];
      if (id === 'demo') {
        return [
          { id: 'sec1', certificationId: 'demo', title: 'Design Secure Architectures', order: 1 },
          { id: 'sec2', certificationId: 'demo', title: 'Design Resilient Architectures', order: 2 }
        ] as Section[];
      }
      const q = query(collection(db, 'sections'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Section));
      docs.sort((a, b) => a.order - b.order);
      return docs;
    }
  });

  if (certLoading || sectionsLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>;
  if (!cert) return <Typography color="error">Certification not found.</Typography>;

  return (
    <Box>
      <Paper sx={{ p: 4, mb: 4, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
        <Typography variant="overline" fontWeight="bold">{cert.provider}</Typography>
        <Typography variant="h3" fontWeight="bold" gutterBottom>{cert.title}</Typography>
        <Typography variant="h6" sx={{ opacity: 0.9, mb: 4 }}>{cert.description}</Typography>
        
        <Stack direction="row" spacing={2}>
          <Button 
            variant="contained" 
            color="secondary" 
            size="large" 
            startIcon={<PlayArrow />}
            onClick={() => navigate(`/practice/${cert.id}`)}
            sx={{ fontWeight: 'bold' }}
          >
            Practice Mode
          </Button>
          <Button 
            variant="outlined" 
            size="large" 
            startIcon={<Assessment />}
            onClick={() => navigate(`/exam/${cert.id}`)}
            sx={{ color: 'white', borderColor: 'white', '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
          >
            Exam Simulation
          </Button>
        </Stack>
      </Paper>

      <Typography variant="h5" fontWeight="bold" gutterBottom>Curriculum Domains</Typography>
      <Paper sx={{ mb: 4 }}>
        <List>
          {sections?.map((section, index) => (
            <Box key={section.id}>
              <ListItem>
                <ListItemIcon>
                  <CheckCircle color="primary" />
                </ListItemIcon>
                <ListItemText 
                  primary={<Typography sx={{ fontWeight: 500 }}>{section.title}</Typography>} 
                  secondary={`Domain ${section.order}`}
                />
              </ListItem>
              {index < (sections.length - 1) && <Divider />}
            </Box>
          ))}
          {sections?.length === 0 && (
            <ListItem>
              <ListItemText primary="No sections found for this certification." />
            </ListItem>
          )}
        </List>
      </Paper>
    </Box>
  );
};
