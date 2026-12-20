export type ChapterId =
  | 'overview'
  | 'unf'
  | 'normalization'
  | 'erd'
  | 'sql'
  | 'justification'
  | 'report';

export interface BranchRow {
  branch_id: number;
  branch_name: string;
  city: string;
  address: string;
}

export interface UserRow {
  user_id: number;
  uid: string | null;
  full_name: string;
  email: string;
  password_hash: string;
  whatsapp_number: string;
  nik_ktp: string | null;
  sim_number: string | null;
  role: 'Customer' | 'Admin' | 'Inspector';
  verification_status: 'Pending' | 'Verified' | 'Rejected';
  ktp_file_url: string | null;
  sim_file_url: string | null;
}

export interface VehicleCategoryRow {
  category_id: number;
  category_name: string;
  vehicle_type: 'Mobil' | 'Motor';
}

export interface VehicleRow {
  vehicle_id: number;
  branch_id: number;
  category_id: number;
  brand: string;
  model: string;
  plate_number: string;
  production_year: number;
  transmission: 'Manual' | 'Automatic';
  seat_capacity: number;
  current_odometer: number;
  daily_rate: number;
  deposit_amount: number;
  overtime_rate_per_hour: number;
  status: 'Available' | 'Rented' | 'Maintenance';
}

export interface DriverRow {
  driver_id: number;
  branch_id: number;
  driver_name: string;
  license_type: 'SIM A' | 'SIM A Umum' | 'SIM B1';
  daily_fee: number;
  status: 'Available' | 'On Duty';
}

export interface AddonRow {
  addon_id: number;
  addon_name: string;
  pricing_type: 'per_rental' | 'per_day';
  price: number;
}

export interface RentalRow {
  rental_id: number;
  booking_code: string;
  user_id: number;
  vehicle_id: number;
  pickup_branch_id: number;
  return_branch_id: number;
  driver_id: number | null;
  service_type: 'Self-Drive' | 'With Driver';
  start_datetime: string;
  end_datetime: string;
  total_amount: number;
  rental_status: 'Pending Payment' | 'Active' | 'Completed' | 'Cancelled';
}

export interface RentalAddonRow {
  rental_addon_id: number;
  rental_id: number;
  addon_id: number;
  quantity: number;
  unit_price_at_booking: number;
  subtotal: number;
}

export interface PaymentRow {
  payment_id: number;
  rental_id: number;
  payment_channel: 'QRIS' | 'Transfer Bank' | 'E-Wallet' | 'Cash';
  amount_paid: number;
  penalty_amount: number;
  proof_file_url: string | null;
  payment_status: 'Pending' | 'Verified' | 'Rejected';
  paid_at: string;
}

export interface InspectionRow {
  inspection_id: number;
  rental_id: number;
  inspector_id: number;
  stage: 'Pickup' | 'Return';
  odometer_reading: number;
  fuel_percentage: number;
  condition_notes: string;
  late_hours: number;
  damage_fee: number;
  inspected_at: string;
}

export interface MaintenanceLogRow {
  log_id: number;
  vehicle_id: number;
  service_type: string;
  cost: number;
  target_odometer: number;
  notes: string;
  serviced_at: string;
}

export interface RentalDatabase {
  branches: BranchRow[];
  users: UserRow[];
  vehicle_categories: VehicleCategoryRow[];
  vehicles: VehicleRow[];
  drivers: DriverRow[];
  addons: AddonRow[];
  rentals: RentalRow[];
  rental_addons: RentalAddonRow[];
  payments: PaymentRow[];
  inspections: InspectionRow[];
  maintenance_logs: MaintenanceLogRow[];
}

export interface UnfRecord {
  booking_code: string;
  customer_name: string;
  customer_email: string;
  nik_ktp: string;
  sim_number: string;
  whatsapp: string;
  vehicle_info: string;
  plate_number: string;
  category: string;
  daily_rate: number;
  pickup_branch: string;
  return_branch: string;
  service_and_driver: string;
  period: string;
  addons_list: string;
  payments_list: string;
  inspections_list: string;
  maintenance_history: string;
  total_amount: number;
  rental_status: string;
}

export interface FunctionalDependency {
  id: string;
  determinant: string;
  dependent: string;
  type: 'Full' | 'Partial' | 'Transitive' | 'Candidate Key';
  table: string;
  explanation: string;
}

export interface SchemaColumnMeta {
  name: string;
  type: string;
  pk?: boolean;
  fk?: string;
  nullable: boolean;
  unique?: boolean;
  defaultValue?: string;
  check?: string;
  note?: string;
}

export interface SchemaTableMeta {
  name: string;
  description: string;
  candidateKeys: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  group: 'Master' | 'Core Transaction' | 'Operations';
  columns: SchemaColumnMeta[];
  tableConstraints?: string[];
  syncNote?: string;
}

export interface ErdRelationship {
  id: string;
  fromTable: string;
  fromColumn: string;
  toTable: string;
  toColumn: string;
  fromCard: '1' | '0..1' | '0..*' | '1..*';
  toCard: '1' | '0..1' | '0..*' | '1..*';
  label: string;
}

export interface QueryResultTable {
  columns: string[];
  rows: Array<Record<string, string | number | null>>;
  numericColumns: string[];
  currencyColumns?: string[];
  percentColumns?: string[];
}

export interface ComplexQueryDefinition {
  id: string;
  title: string;
  subtitle: string;
  featuresUsed: string[];
  businessQuestion: string;
  sql: string;
}
