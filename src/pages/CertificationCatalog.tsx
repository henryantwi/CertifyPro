import { Box, Typography, Card, CardContent, CardMedia, CardActionArea, CircularProgress, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Certification } from '../types';
import { useNavigate } from 'react-router';

export const CertificationCatalog = () => {
  const navigate = useNavigate();

  const { data: certifications, isLoading, error } = useQuery({
    queryKey: ['certifications'],
    retry: false,
    queryFn: async () => {
      const q = query(collection(db, 'certifications'), where('isPublished', '==', true));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Certification));
      if (docs.length === 0) {
        docs.push({
          id: 'demo',
          provider: 'AWS',
          title: 'AWS Certified Solutions Architect - Associate (Demo)',
          description: 'Validate your expertise in designing distributed systems on AWS. This is a demo certification.',
          sections: [],
          imageUrl: '',
          isPublished: true
        });
      }
      return docs;
    }
  });

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>;
  if (error) return <Typography color="error">Error loading certifications.</Typography>;
  
  const certs = certifications || [];

  // Group by provider
  const providers = Array.from(new Set(certs.map(c => c.provider)));

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>Certification Catalog</Typography>
      <Typography color="text.secondary" mb={4}>Select a certification to begin your practice journey.</Typography>

      {providers.length === 0 && (
        <Typography>No certifications available yet. Ask an admin to upload some.</Typography>
      )}

      {providers.map(provider => (
        <Box key={provider} sx={{ mb: 6 }}>
          <Typography variant="h5" fontWeight="bold" sx={{ mb: 2, pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
            {provider}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
            {certs.filter(c => c.provider === provider).map(cert => (
              <Box key={cert.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                  <CardActionArea onClick={() => navigate(`/catalog/${cert.id}`)} sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                    {cert.imageUrl ? (
                      <CardMedia component="img" height="140" image={cert.imageUrl} alt={cert.title} />
                    ) : (
                      <Box sx={{ height: 140, bgcolor: 'primary.light', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography variant="h3" color="white" fontWeight="bold">
                          {provider.charAt(0)}
                        </Typography>
                      </Box>
                    )}
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography gutterBottom variant="h6" component="div" fontWeight="bold">
                        {cert.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {cert.description.length > 100 ? cert.description.substring(0, 100) + '...' : cert.description}
                      </Typography>
                      <Chip label="Practice Available" size="small" color="primary" variant="outlined" />
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
};
