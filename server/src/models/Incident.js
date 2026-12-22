import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, trim: true, maxlength: 3000, default: '' },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  category: { type: String, enum: ['Server', 'Database', 'Network', 'Application'], default: 'Application' },
  assignedTo: { type: String, trim: true, maxlength: 80, default: '' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  statusHistory: [{
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, required: true, default: Date.now },
  }],
}, { timestamps: true });

incidentSchema.index({ updatedAt: -1 });
incidentSchema.index({ status: 1, severity: 1, category: 1, updatedAt: -1 });
incidentSchema.index({ createdBy: 1, updatedAt: -1 });

export default mongoose.model('Incident', incidentSchema);
