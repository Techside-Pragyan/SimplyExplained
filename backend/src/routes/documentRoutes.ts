import { Router, Response } from 'express';
import pdfParse from 'pdf-parse';
import { aiService } from '../services/aiService';
import { authMiddleware, AuthRequest } from '../middlewares/authMiddleware';

const router = Router();

// @route   POST /api/docs/analyze
// @desc    Analyze uploaded PDF textbook or text content and generate academic packs
router.post('/analyze', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { pdfBase64, textContent } = req.body;

  if (!pdfBase64 && !textContent) {
    res.status(400).json({ message: 'Please provide either a base64 encoded PDF file or text content.' });
    return;
  }

  try {
    let parsedText = '';

    if (pdfBase64) {
      // Decode base64 PDF to buffer
      const pdfBuffer = Buffer.from(pdfBase64, 'base64');
      
      // Parse PDF contents
      const pdfData = await pdfParse(pdfBuffer);
      parsedText = pdfData.text;
      
      console.log(`📄 [Document Analyzer] Extracted ${parsedText.length} characters from uploaded PDF.`);
    } else {
      parsedText = textContent;
      console.log(`📄 [Document Analyzer] Received ${parsedText.length} characters of plain text.`);
    }

    if (!parsedText || parsedText.trim().length === 0) {
      res.status(400).json({ message: 'No readable text content found in the document.' });
      return;
    }

    // Call Gemini PDF analyzer service
    const analysisResults = await aiService.generatePdfAnalysis(parsedText);

    res.json(analysisResults);
  } catch (error: any) {
    console.error('PDF Analysis Route Error:', error);
    res.status(500).json({ message: 'Failed to process document. Ensure the file is not password-protected and contains extractable text.' });
  }
});

export default router;
