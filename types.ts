export interface ClientInfo {
  bciNumber: string;
  clientName: string;
}

export interface InstrumentInfo {
  designation: string;
  brand: string;
  type: string;
  serialNumber: string;
  code: string;
  unit: string;
  range: string;
  graduation: string;
  resolution: string;
  assignment: string;
}

export interface MeansUsed {
  designation: string;
  code: string;
}

export interface Environment {
  temperature: { min: string; max: string };
  humidity: { min: string; max: string };
  pressure: { min: string; max: string };
}

export interface MeasurementRow {
  id: string;
  referenceValue: string;
  readValue: string;
  error: string; // Calculated
  uncertainty: string;
}

export interface Signatures {
  calibratedBy: string;
  calibratedDate: string;
  approvedBy: string;
  approvedDate: string;
}

export interface ReportData {
  client: ClientInfo;
  instrument: InstrumentInfo;
  means: MeansUsed;
  environment: Environment;
  measurements: MeasurementRow[];
  observations: string;
  signatures: Signatures;
}