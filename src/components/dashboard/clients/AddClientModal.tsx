import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { FitnessGoal } from '../../../data/mockClients';

type WeightUnit = 'lbs' | 'kg';
const LBS_TO_KG = 0.45359237;

interface AddClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (clientData: any) => void;
  editingClient?: any | null;
  onUpdate?: (clientData: any) => void;
}

const defaultForm = {
  fullName: '',
  email: '',
  phone: '',
  age: '',
  gender: 'Male',
  currentWeight: '',
  targetWeight: '',
  bodyFatPercentage: '',
  height: '',
  goal: 'Maintenance' as FitnessGoal,
};

export default function AddClientModal({ isOpen, onClose, onAdd, editingClient, onUpdate }: AddClientModalProps) {
  const [formData, setFormData] = useState(defaultForm);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lbs');
  const isEditing = !!editingClient;

  // Populate form when editing
  useEffect(() => {
    if (editingClient) {
      setFormData({
        fullName: editingClient.fullName || '',
        email: editingClient.email || '',
        phone: editingClient.phone || '',
        age: editingClient.age?.toString() || '',
        gender: editingClient.gender || 'Male',
        currentWeight: editingClient.currentWeight?.toString() || '',
        targetWeight: editingClient.targetWeight?.toString() || '',
        bodyFatPercentage: editingClient.bodyFatPercentage?.toString() || '',
        height: editingClient.height?.toString() || '',
        goal: editingClient.goal || 'Maintenance',
      });
      setWeightUnit('lbs'); // Data is stored in lbs
    } else {
      setFormData(defaultForm);
      setWeightUnit('lbs');
    }
  }, [editingClient, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toggleWeightUnit = () => {
    const newUnit = weightUnit === 'lbs' ? 'kg' : 'lbs';
    // Convert displayed values
    if (formData.currentWeight) {
      const val = parseFloat(formData.currentWeight);
      const converted = newUnit === 'kg' ? Math.round(val * LBS_TO_KG * 10) / 10 : Math.round(val / LBS_TO_KG);
      setFormData(prev => ({ ...prev, currentWeight: converted.toString() }));
    }
    if (formData.targetWeight) {
      const val = parseFloat(formData.targetWeight);
      const converted = newUnit === 'kg' ? Math.round(val * LBS_TO_KG * 10) / 10 : Math.round(val / LBS_TO_KG);
      setFormData(prev => ({ ...prev, targetWeight: converted.toString() }));
    }
    setWeightUnit(newUnit);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Always convert to lbs for storage
    let currentWeight = parseFloat(formData.currentWeight);
    let targetWeight = parseFloat(formData.targetWeight);
    if (weightUnit === 'kg') {
      currentWeight = Math.round(currentWeight / LBS_TO_KG);
      targetWeight = Math.round(targetWeight / LBS_TO_KG);
    }

    const clientData = {
      ...formData,
      age: parseInt(formData.age),
      currentWeight,
      targetWeight,
      bodyFatPercentage: formData.bodyFatPercentage ? parseFloat(formData.bodyFatPercentage) : undefined,
      height: formData.height ? parseFloat(formData.height) : undefined,
    };

    if (isEditing && onUpdate) {
      onUpdate({ ...clientData, id: editingClient.id });
    } else {
      onAdd(clientData);
    }
    onClose();
  };

  const inputClasses = "w-full px-4 py-2.5 rounded-lg bg-[#101010] border border-white/[0.07] focus:outline-none focus:border-[#d5f602]/50 focus:ring-1 focus:ring-[#d5f602]/20 text-white placeholder-white/25 text-xs transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] rounded-t-2xl sm:rounded-xl bg-[#0b0b0b] border border-white/[0.07] shadow-2xl overflow-y-auto px-6 py-6 pb-[max(1.5rem,calc(1.5rem+env(safe-area-inset-bottom)))] md:p-8 animate-fade-rise">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10 text-white/60 hover:text-white"
        >
          <X size={16} />
        </button>

        <h2 className="text-xl font-semibold text-white mb-6">
          {isEditing ? 'Edit Client' : 'Add New Client'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4 font-inter">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Full Name</label>
              <input 
                required type="text" name="fullName" value={formData.fullName} onChange={handleChange}
                className={inputClasses}
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Email</label>
              <input 
                required type="email" name="email" value={formData.email} onChange={handleChange}
                className={inputClasses}
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Phone</label>
              <input 
                required type="tel" name="phone" value={formData.phone} onChange={handleChange}
                className={inputClasses}
                placeholder="(555) 000-0000"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Age</label>
              <input 
                required type="number" name="age" value={formData.age} onChange={handleChange}
                className={inputClasses}
                placeholder="30"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Gender</label>
              <select 
                name="gender" value={formData.gender} onChange={handleChange}
                className={inputClasses}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Weight section with unit toggle */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-white/40 px-1">Weight</label>
              <button
                type="button"
                onClick={toggleWeightUnit}
                className="flex items-center bg-[#101010] rounded-lg p-0.5 border border-white/[0.07]"
              >
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                  weightUnit === 'lbs' 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/40'
                }`}>LBS</span>
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                  weightUnit === 'kg' 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/40'
                }`}>KG</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-white/40 px-1">Current Weight ({weightUnit})</label>
                <input 
                  required type="number" step="0.1" name="currentWeight" value={formData.currentWeight} onChange={handleChange}
                  className={inputClasses}
                  placeholder={weightUnit === 'lbs' ? '170' : '77'}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-white/40 px-1">Target Weight ({weightUnit})</label>
                <input 
                  required type="number" step="0.1" name="targetWeight" value={formData.targetWeight} onChange={handleChange}
                  className={inputClasses}
                  placeholder={weightUnit === 'lbs' ? '160' : '73'}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Body Fat % (optional)</label>
              <input 
                type="number" step="0.1" name="bodyFatPercentage" value={formData.bodyFatPercentage} onChange={handleChange}
                className={inputClasses}
                placeholder="18"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-white/40 px-1">Height (inches, optional)</label>
              <input 
                type="number" step="0.1" name="height" value={formData.height} onChange={handleChange}
                className={inputClasses}
                placeholder="70"
              />
            </div>
          </div>

          <div className="space-y-1 pb-4">
            <label className="text-[11px] font-medium text-white/40 px-1">Fitness Goal</label>
            <select 
              name="goal" value={formData.goal} onChange={handleChange}
              className={inputClasses}
            >
              <option value="Bulking">Bulking</option>
              <option value="Cutting">Cutting</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Recomp">Recomp</option>
            </select>
          </div>

          <button 
            type="submit"
            className="w-full py-3 rounded-lg bg-[#d5f602] text-black font-semibold text-sm hover:bg-[#e2fa36] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isEditing ? 'Save Changes' : 'Create Client'}
          </button>
        </form>
      </div>
    </div>
  );
}
