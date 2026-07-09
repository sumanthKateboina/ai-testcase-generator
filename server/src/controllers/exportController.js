const Project = require('../models/Project');
const Generation = require('../models/Generation');
const PDFDocument = require('pdfkit');

// @desc    Export generated test cases as Markdown
// @route   GET /api/export/markdown/:projectId
// @access  Private
const exportMarkdown = async (req, res) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const generations = await Generation.find({ projectId }).sort({ createdAt: -1 });

    let markdown = `# Generated Test Suites for ${project.projectName}\n`;
    markdown += `**Technologies**: ${project.detectedTechnologies.join(', ')}\n`;
    markdown += `**Exported on**: ${new Date().toLocaleString()}\n\n`;
    markdown += `*Generated automatically using TestGenAI.*\n\n---\n\n`;

    if (generations.length === 0) {
      markdown += `*No test cases have been generated yet for this workspace.*\n`;
    } else {
      generations.forEach((gen, idx) => {
        markdown += `## Test Suite ${idx + 1}: ${gen.generationType.toUpperCase()} tests\n`;
        markdown += `*Generated: ${new Date(gen.createdAt).toLocaleString()} | Rating: ${gen.feedback?.liked ? 'Liked' : 'No rating'}*\n\n`;
        markdown += `${gen.generatedContent}\n\n`;
        markdown += `---\n\n`;
      });
    }

    res.setHeader('Content-disposition', `attachment; filename=${project.projectName.replace(/\s+/g, '_')}_tests.md`);
    res.setHeader('Content-type', 'text/markdown');
    res.send(markdown);
  } catch (error) {
    console.error('Markdown export error:', error.message);
    res.status(500).json({ message: 'Error exporting markdown file' });
  }
};

// @desc    Export generated test cases as JSON
// @route   GET /api/export/json/:projectId
// @access  Private
const exportJson = async (req, res) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const generations = await Generation.find({ projectId }).sort({ createdAt: -1 });

    const output = {
      project: {
        id: project._id,
        name: project.projectName,
        technologies: project.detectedTechnologies,
        createdAt: project.createdAt
      },
      exportedAt: new Date(),
      totalSuites: generations.length,
      testSuites: generations.map(g => ({
        id: g._id,
        type: g.generationType,
        content: g.generatedContent,
        feedback: g.feedback,
        qualityScore: g.qualityScore,
        createdAt: g.createdAt
      }))
    };

    res.setHeader('Content-disposition', `attachment; filename=${project.projectName.replace(/\s+/g, '_')}_tests.json`);
    res.setHeader('Content-type', 'application/json');
    res.send(JSON.stringify(output, null, 2));
  } catch (error) {
    console.error('JSON export error:', error.message);
    res.status(500).json({ message: 'Error exporting JSON file' });
  }
};

// @desc    Export generated test cases as styled PDF
// @route   GET /api/export/pdf/:projectId
// @access  Private
const exportPdf = async (req, res) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const generations = await Generation.find({ projectId }).sort({ createdAt: -1 });

    // Initialize PDF Document
    const doc = new PDFDocument({
      margin: 50,
      size: 'A4',
      info: {
        Title: `${project.projectName} - Test Cases`,
        Author: 'TestGenAI',
      }
    });

    // Configure response headers
    res.setHeader('Content-disposition', `attachment; filename=${project.projectName.replace(/\s+/g, '_')}_tests.pdf`);
    res.setHeader('Content-type', 'application/pdf');

    // Pipe PDF generation to HTTP response
    doc.pipe(res);

    // Title Block
    doc.fillColor('#4F46E5').fontSize(26).font('Helvetica-Bold').text('TestGenAI Report', { align: 'left' });
    doc.fillColor('#1F2937').fontSize(14).font('Helvetica').text(`Test Suite Document for ${project.projectName}`, { align: 'left' });
    
    // Horizontal separator
    doc.moveTo(50, 100).lineTo(545, 100).strokeColor('#E5E7EB').lineWidth(1).stroke();
    doc.moveDown(2);

    // Meta details
    doc.fillColor('#4B5563').fontSize(10).font('Helvetica-Bold').text('Technologies: ', { continued: true });
    doc.font('Helvetica').text(project.detectedTechnologies.join(', '));
    doc.font('Helvetica-Bold').text('Export Date: ', { continued: true });
    doc.font('Helvetica').text(new Date().toLocaleString());
    doc.font('Helvetica-Bold').text('Total Generated Suites: ', { continued: true });
    doc.font('Helvetica').text(String(generations.length));
    doc.moveDown(3);

    if (generations.length === 0) {
      doc.fillColor('#9CA3AF').fontSize(12).font('Helvetica-Oblique').text('No test suites generated yet in this project workspace.', { align: 'center' });
    } else {
      generations.forEach((gen, idx) => {
        // Page break if near bottom
        if (doc.y > 600) {
          doc.addPage();
        }

        doc.fillColor('#4F46E5').fontSize(16).font('Helvetica-Bold').text(`Suite ${idx + 1}: ${gen.generationType.toUpperCase()} Tests`);
        doc.fillColor('#6B7280').fontSize(9).font('Helvetica').text(`Generated on: ${new Date(gen.createdAt).toLocaleString()}`);
        doc.moveDown(1);

        // Remove markdown tags and format code content
        let cleanCode = gen.generatedContent;
        // Strip backticks like ```javascript or ```
        cleanCode = cleanCode.replace(/```[a-zA-Z0-9]*\n/g, '').replace(/```/g, '');

        // Draw a dark gray code background box
        const startY = doc.y;
        const boxWidth = 495;
        
        // Calculate text height to size the box
        doc.font('Courier').fontSize(8.5);
        const textHeight = doc.heightOfString(cleanCode, { width: boxWidth - 20 });
        
        // Background padding rectangle
        doc.rect(50, startY, boxWidth, textHeight + 20)
           .fillColor('#1F293D')
           .fill();

        // Overlay text
        doc.fillColor('#F3F4F6')
           .text(cleanCode, 60, startY + 10, {
             width: boxWidth - 20,
             align: 'left',
             lineGap: 2
           });

        // Advance document cursor past the box
        doc.y = startY + textHeight + 30;
      });
    }

    // End Document
    doc.end();
  } catch (error) {
    console.error('PDF export error:', error.message);
    // Don't write headers if already sent
    if (!res.headersSent) {
      res.status(500).json({ message: 'Error compiling PDF document file' });
    }
  }
};

module.exports = {
  exportMarkdown,
  exportJson,
  exportPdf,
};
