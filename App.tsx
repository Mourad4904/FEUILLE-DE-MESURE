import React, { useState, useCallback } from 'react';
import { FileText, Printer, Save, Plus, Trash2, Download, AlertCircle, RotateCcw } from 'lucide-react';
import Section from './components/Section';
import Input from './components/Input';
import MccLogo from './components/MccLogo';
import { generatePDF } from './services/pdfService';
import { ReportData, MeasurementRow } from './types';

// Initial Empty State
const initialData: ReportData = {
  client: { bciNumber: '', clientName: '' },
  instrument: { designation: '', brand: '', type: '', serialNumber: '', code: '', unit: '', range: '', graduation: '', resolution: '', assignment: '' },
  means: { designation: '', code: '' },
  environment: {
    temperature: { min: '', max: '' },
    humidity: { min: '', max: '' },
    pressure: { min: '', max: '' }
  },
  measurements: [
    { id: '1', referenceValue: '', readValue: '', error: '', uncertainty: '' },
    { id: '2', referenceValue: '', readValue: '', error: '', uncertainty: '' },
    { id: '3', referenceValue: '', readValue: '', error: '', uncertainty: '' },
  ],
  observations: '',
  signatures: { calibratedBy: '', calibratedDate: '', approvedBy: '', approvedDate: '' }
};

const App: React.FC = () => {
  const [data, setData] = useState<ReportData>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Generic Change Handler for nested objects
  const handleChange = (section: keyof ReportData, field: string, value: string, subField?: string) => {
    // Clear specific error when user types
    if (section === 'client' && field === 'clientName') {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    
    setData(prev => {
      if (subField && typeof prev[section] === 'object') {
        // Handle nested like environment.temperature.min
        return {
          ...prev,
          [section]: {
            ...prev[section] as any,
            [field]: {
              ...(prev[section] as any)[field],
              [subField]: value
            }
          }
        };
      } else if (typeof prev[section] === 'object' && !Array.isArray(prev[section])) {
        // Handle standard nested like client.name
        return {
          ...prev,
          [section]: {
            ...prev[section] as any,
            [field]: value
          }
        };
      } else if (section === 'observations') {
        return { ...prev, observations: value };
      }
      return prev;
    });
  };

  // Measurement Table Logic
  const handleMeasurementChange = (id: string, field: keyof MeasurementRow, value: string) => {
    setData(prev => {
      const newMeasurements = prev.measurements.map(row => {
        if (row.id !== id) return row;
        const updatedRow = { ...row, [field]: value };
        
        // Auto-calculate error
        if (field === 'referenceValue' || field === 'readValue') {
          const ref = parseFloat(updatedRow.referenceValue);
          const read = parseFloat(updatedRow.readValue);
          if (!isNaN(ref) && !isNaN(read)) {
            updatedRow.error = (read - ref).toFixed(3).replace(/\.?0+$/, ''); // Clean trim
          } else {
            updatedRow.error = '';
          }
        }
        return updatedRow;
      });
      return { ...prev, measurements: newMeasurements };
    });
  };

  const addRow = () => {
    setData(prev => ({
      ...prev,
      measurements: [...prev.measurements, { id: Date.now().toString(), referenceValue: '', readValue: '', error: '', uncertainty: '' }]
    }));
  };

  const removeRow = (id: string) => {
    setData(prev => ({
      ...prev,
      measurements: prev.measurements.filter(m => m.id !== id)
    }));
  };

  // Prevent non-numeric input helper
  const handleNumericKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow: navigation keys, backspace, delete, tab, escape, enter
    if (['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      return;
    }
    // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X (Copy/Paste)
    if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(e.key.toLowerCase())) {
      return;
    }
    
    // Check if key is a number
    if (/^[0-9]$/.test(e.key)) {
      return;
    }
    
    // Allow decimal point (only one)
    if ((e.key === '.' || e.key === ',') && !e.currentTarget.value.includes('.') && !e.currentTarget.value.includes(',')) {
      return;
    }
    
    // Allow negative sign (only at start)
    if (e.key === '-' && e.currentTarget.selectionStart === 0 && !e.currentTarget.value.includes('-')) {
      return;
    }

    // Block everything else
    e.preventDefault();
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!data.client.clientName.trim()) {
      newErrors.clientName = 'Client Name is required';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleGeneratePDF = useCallback(() => {
    setSubmitError(null);
    if (validateForm()) {
      try {
        generatePDF(data);
      } catch (err) {
        console.error("PDF Generation failed", err);
        setSubmitError("Failed to generate PDF. Please check your data.");
      }
    } else {
      setSubmitError("Please fill in all required fields marked in red.");
      // Scroll to top to see errors
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [data]);

  const handleReset = useCallback(() => {
    if (window.confirm("Are you sure you want to clear the entire form? All data will be lost.")) {
      setData(initialData);
      setErrors({});
      setSubmitError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {/* Navbar */}
      <nav className="bg-blue-900 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="bg-white p-1 rounded-sm">
               <MccLogo className="h-8 w-auto" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">MEASUREMENT CONTROL CENTER</h1>
              <p className="text-xs text-blue-200">FM.Div.01/03 • Calibration Sheet</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button 
              onClick={handleReset}
              className="flex items-center space-x-2 bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded transition-colors shadow-sm"
              title="Clear Form"
            >
              <RotateCcw size={18} />
              <span>Clear Form</span>
            </button>
            <button 
              onClick={handleGeneratePDF}
              className="flex items-center space-x-2 bg-yellow-500 hover:bg-yellow-400 text-blue-900 font-bold py-2 px-4 rounded transition-colors shadow-sm"
              title="Generate PDF Report"
            >
              <Download size={18} />
              <span>Generate Report</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto mt-8 px-4">
        
        {/* Error Banner */}
        {submitError && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded shadow-sm flex items-start">
            <AlertCircle className="text-red-500 mr-3 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-bold text-red-800">Validation Error</h3>
              <p className="text-sm text-red-700">{submitError}</p>
            </div>
          </div>
        )}

        {/* Document Header Representation */}
        <div className="bg-white border border-gray-300 p-6 mb-6 shadow-sm flex flex-col md:flex-row justify-between items-center text-center md:text-left relative overflow-hidden">
           {/* Visual watermark/logo for screen */}
           <div className="absolute top-0 left-0 p-4 opacity-10 pointer-events-none md:opacity-100 md:static md:pointer-events-auto md:mr-8">
             <MccLogo className="h-16 w-auto" />
           </div>

           <div className="mb-4 md:mb-0 z-10">
             <h2 className="text-xl font-bold text-gray-800">FEUILLE DE MESURE ETALONNAGE</h2>
             <p className="text-sm text-gray-500 mt-1">ET VERIFICATION (DIVERS)</p>
           </div>
           
           <div className="text-xs text-gray-500 text-right z-10 bg-white/80 p-2 rounded">
             <p className="text-blue-600 font-semibold">SYSTÈME DE MANAGEMENT INTEGRE</p>
             <p className="font-bold">ISO 9001, 14001, 45001 & 17025</p>
           </div>
        </div>

        {/* 1. Client Info */}
        <Section title="1. Informations liées au client">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input 
              label="Client *" 
              value={data.client.clientName} 
              onChange={(e) => handleChange('client', 'clientName', e.target.value)}
              error={errors.clientName}
              placeholder="Enter client name"
            />
            <Input 
              label="N° BCI" 
              value={data.client.bciNumber} 
              onChange={(e) => handleChange('client', 'bciNumber', e.target.value)} 
            />
          </div>
        </Section>

        {/* 2. Instrument Info */}
        <Section title="2. Identification de l'instrument">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <Input label="Désignation" value={data.instrument.designation} onChange={(e) => handleChange('instrument', 'designation', e.target.value)} />
            <Input label="Marque" value={data.instrument.brand} onChange={(e) => handleChange('instrument', 'brand', e.target.value)} />
            <Input label="Type" value={data.instrument.type} onChange={(e) => handleChange('instrument', 'type', e.target.value)} />
            <Input label="N° de série" value={data.instrument.serialNumber} onChange={(e) => handleChange('instrument', 'serialNumber', e.target.value)} />
            <Input label="Code" value={data.instrument.code} onChange={(e) => handleChange('instrument', 'code', e.target.value)} />
            <Input label="Unité" value={data.instrument.unit} onChange={(e) => handleChange('instrument', 'unit', e.target.value)} />
            <Input label="Etendue de mesure" value={data.instrument.range} onChange={(e) => handleChange('instrument', 'range', e.target.value)} />
            <Input label="Graduation" value={data.instrument.graduation} onChange={(e) => handleChange('instrument', 'graduation', e.target.value)} />
            <Input label="Résolution" value={data.instrument.resolution} onChange={(e) => handleChange('instrument', 'resolution', e.target.value)} />
            <Input label="Affectation" value={data.instrument.assignment} onChange={(e) => handleChange('instrument', 'assignment', e.target.value)} />
          </div>
        </Section>

        {/* 3. Means Used */}
        <Section title="3. Moyens utilisés">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Désignation" className="md:col-span-2" value={data.means.designation} onChange={(e) => handleChange('means', 'designation', e.target.value)} />
            <Input label="Code" value={data.means.code} onChange={(e) => handleChange('means', 'code', e.target.value)} />
          </div>
        </Section>

        {/* 4. Environment */}
        <Section title="4. Conditions d'ambiance">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-3 rounded border border-blue-100">
              <h4 className="text-sm font-bold text-blue-800 mb-2">Température (°C)</h4>
              <div className="grid grid-cols-2 gap-2">
                <Input 
                  label="Min" 
                  type="number" 
                  value={data.environment.temperature.min} 
                  onChange={(e) => handleChange('environment', 'temperature', e.target.value, 'min')} 
                  onKeyDown={handleNumericKeyDown}
                />
                <Input 
                  label="Max" 
                  type="number" 
                  value={data.environment.temperature.max} 
                  onChange={(e) => handleChange('environment', 'temperature', e.target.value, 'max')} 
                  onKeyDown={handleNumericKeyDown}
                />
              </div>
            </div>
            <div className="bg-blue-50 p-3 rounded border border-blue-100">
              <h4 className="text-sm font-bold text-blue-800 mb-2">Humidité (%)</h4>
              <div className="grid grid-cols-2 gap-2">
                <Input 
                  label="Min" 
                  type="number" 
                  value={data.environment.humidity.min} 
                  onChange={(e) => handleChange('environment', 'humidity', e.target.value, 'min')} 
                  onKeyDown={handleNumericKeyDown}
                />
                <Input 
                  label="Max" 
                  type="number" 
                  value={data.environment.humidity.max} 
                  onChange={(e) => handleChange('environment', 'humidity', e.target.value, 'max')} 
                  onKeyDown={handleNumericKeyDown}
                />
              </div>
            </div>
            <div className="bg-blue-50 p-3 rounded border border-blue-100">
              <h4 className="text-sm font-bold text-blue-800 mb-2">Pression (hPa)</h4>
              <div className="grid grid-cols-2 gap-2">
                <Input 
                  label="Min" 
                  type="number" 
                  value={data.environment.pressure.min} 
                  onChange={(e) => handleChange('environment', 'pressure', e.target.value, 'min')} 
                  onKeyDown={handleNumericKeyDown}
                />
                <Input 
                  label="Max" 
                  type="number" 
                  value={data.environment.pressure.max} 
                  onChange={(e) => handleChange('environment', 'pressure', e.target.value, 'max')} 
                  onKeyDown={handleNumericKeyDown}
                />
              </div>
            </div>
          </div>
        </Section>

        {/* 5. Results Table */}
        <Section title="5. Résultats d'étalonnage/vérification">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                <tr>
                  <th className="px-4 py-3 border border-gray-300">Valeur de référence</th>
                  <th className="px-4 py-3 border border-gray-300">Valeur lue</th>
                  <th className="px-4 py-3 border border-gray-300 bg-gray-200">Erreur / Ecart</th>
                  <th className="px-4 py-3 border border-gray-300 w-16 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.measurements.map((row) => (
                  <tr key={row.id} className="bg-white hover:bg-gray-50">
                    <td className="border border-gray-300 p-0">
                      <input 
                        type="number" 
                        className="w-full p-2 outline-none focus:bg-blue-50" 
                        placeholder="0.00"
                        value={row.referenceValue}
                        onChange={(e) => handleMeasurementChange(row.id, 'referenceValue', e.target.value)}
                        onKeyDown={handleNumericKeyDown}
                      />
                    </td>
                    <td className="border border-gray-300 p-0">
                      <input 
                        type="number" 
                        className="w-full p-2 outline-none focus:bg-blue-50" 
                        placeholder="0.00"
                        value={row.readValue}
                        onChange={(e) => handleMeasurementChange(row.id, 'readValue', e.target.value)}
                        onKeyDown={handleNumericKeyDown}
                      />
                    </td>
                    <td className="border border-gray-300 p-2 bg-gray-50 font-mono font-medium text-blue-700">
                      {row.error}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      <button 
                        onClick={() => removeRow(row.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Remove row"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button 
            onClick={addRow}
            className="mt-4 flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 font-semibold"
          >
            <Plus size={16} />
            <span>Add Measurement Row</span>
          </button>
        </Section>

        {/* 6. Observations */}
        <Section title="6. Observations">
          <textarea 
            className="w-full h-32 p-3 bg-gray-50 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
            placeholder="Entrez vos observations ici..."
            value={data.observations}
            onChange={(e) => handleChange('observations', '', e.target.value)}
          />
        </Section>

        {/* 7. Signatures */}
        <Section title="7. Personnes liées à la réalisation">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Calibrated By */}
            <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h4 className="font-bold text-gray-700 mb-2 border-b pb-1">Étalonné par</h4>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Nom" value={data.signatures.calibratedBy} onChange={(e) => handleChange('signatures', 'calibratedBy', e.target.value)} />
                <Input label="Date" type="date" value={data.signatures.calibratedDate} onChange={(e) => handleChange('signatures', 'calibratedDate', e.target.value)} />
              </div>
            </div>

            {/* Approved By */}
            <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h4 className="font-bold text-gray-700 mb-2 border-b pb-1">Approbation</h4>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Nom" value={data.signatures.approvedBy} onChange={(e) => handleChange('signatures', 'approvedBy', e.target.value)} />
                <Input label="Date" type="date" value={data.signatures.approvedDate} onChange={(e) => handleChange('signatures', 'approvedDate', e.target.value)} />
              </div>
            </div>
          </div>
        </Section>
        
        <div className="h-10"></div>
      </main>
    </div>
  );
};

export default App;