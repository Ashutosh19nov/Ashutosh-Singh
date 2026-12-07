import type {
  ApprovalWorkflowItem,
  AuditLogEntry,
  BillOfMaterials,
  BillingDocument,
  Customer,
  DemandHistoryPoint,
  ERPState,
  GLPosting,
  GoodsReceipt,
  InspectionLot,
  InventoryRecord,
  Material,
  MaterialCategory,
  MaterialDocument,
  NotificationItem,
  OrgEntity,
  OutboundDelivery,
  ProductionOrder,
  PurchaseOrder,
  PurchaseRequisition,
  QualityNotification,
  ReturnOrder,
  RFQ,
  SalesOrder,
  Shipment,
  ShipmentStatus,
  StorageBin,
  UserAccount,
  Vehicle,
  Vendor,
  VendorInvoice,
  VendorQuotation,
  WarehouseTask,
  WorkCentre,
} from '../types/erp.ts';

export function createInitialERPState(): ERPState {
  const orgEntities: OrgEntity[] = [
    { id: 'ORG-01', type: 'Client', code: '100', name: 'GIM Global Production Client', currency: 'INR', status: 'Active' },
    { id: 'ORG-02', type: 'Company', code: 'GIM000', name: 'Global Industrial Holdings', currency: 'INR', status: 'Active' },
    { id: 'ORG-03', type: 'Company Code', code: 'GIM001', name: 'Global Industrial Manufacturing Ltd.', parentCode: 'GIM000', location: 'Pune, India', currency: 'INR', status: 'Active' },
    { id: 'ORG-04', type: 'Plant', code: '1000', name: 'Plant 1000 – Manufacturing Plant', parentCode: 'GIM001', location: 'Chakan MIDC, Pune', status: 'Active' },
    { id: 'ORG-05', type: 'Plant', code: '2000', name: 'Plant 2000 – Distribution Centre', parentCode: 'GIM001', location: 'Bhiwandi, Mumbai', status: 'Active' },
    { id: 'ORG-06', type: 'Plant', code: '3000', name: 'Plant 3000 – Regional Warehouse', parentCode: 'GIM001', location: 'Peenya, Bengaluru', status: 'Active' },
    { id: 'ORG-07', type: 'Storage Location', code: 'RM01', name: 'Raw Materials Store', parentCode: '1000', location: 'Bay A1–A4', status: 'Active' },
    { id: 'ORG-08', type: 'Storage Location', code: 'FG01', name: 'Finished Goods Store', parentCode: '1000', location: 'Bay B1–B6', status: 'Active' },
    { id: 'ORG-09', type: 'Storage Location', code: 'SP01', name: 'Spare Parts Store', parentCode: '1000', location: 'Bay C1–C2', status: 'Active' },
    { id: 'ORG-10', type: 'Storage Location', code: 'PK01', name: 'Packaging Materials Store', parentCode: '2000', location: 'Bay P1–P3', status: 'Active' },
    { id: 'ORG-11', type: 'Purchasing Organization', code: 'GPO1', name: 'Global Central Purchasing Org', parentCode: 'GIM001', status: 'Active' },
    { id: 'ORG-12', type: 'Purchasing Group', code: 'PG1', name: 'Metals & Direct Raw Materials', parentCode: 'GPO1', status: 'Active' },
    { id: 'ORG-13', type: 'Purchasing Group', code: 'PG2', name: 'Electro-Mechanical & Drives', parentCode: 'GPO1', status: 'Active' },
    { id: 'ORG-14', type: 'Purchasing Group', code: 'PG3', name: 'MRO, Spares & Packaging', parentCode: 'GPO1', status: 'Active' },
    { id: 'ORG-15', type: 'Sales Organization', code: 'GSO1', name: 'India Industrial Sales Org', parentCode: 'GIM001', status: 'Active' },
    { id: 'ORG-16', type: 'Distribution Channel', code: '10', name: 'Direct OEM & Enterprise B2B', parentCode: 'GSO1', status: 'Active' },
    { id: 'ORG-17', type: 'Distribution Channel', code: '20', name: 'Authorized Distributor Network', parentCode: 'GSO1', status: 'Active' },
    { id: 'ORG-18', type: 'Division', code: '01', name: 'Industrial Pumps & Hydraulics', parentCode: 'GSO1', status: 'Active' },
    { id: 'ORG-19', type: 'Division', code: '02', name: 'Automation & Power Drives', parentCode: 'GSO1', status: 'Active' },
    { id: 'ORG-20', type: 'Shipping Point', code: 'SP10', name: 'Pune Manufacturing Dispatch Gate', parentCode: '1000', status: 'Active' },
    { id: 'ORG-21', type: 'Shipping Point', code: 'SP20', name: 'Mumbai DC Cross-Dock Gate', parentCode: '2000', status: 'Active' },
    { id: 'ORG-22', type: 'Warehouse Number', code: 'WH1', name: 'Pune Automated High-Bay EWM', parentCode: '1000', status: 'Active' },
    { id: 'ORG-23', type: 'Warehouse Number', code: 'WH2', name: 'Mumbai Distribution EWM Hub', parentCode: '2000', status: 'Active' },
    { id: 'ORG-24', type: 'Loading Point', code: 'LP01', name: 'Heavy Freight Dock 01–04', parentCode: 'SP10', status: 'Active' },
  ];

  const vendors: Vendor[] = [
    { vendorCode: 'VND-1001', name: 'Bharat Forge & Alloys Ltd.', address: 'Plot 42, Pimpri Industrial Area', city: 'Pune', gstin: '27AAACB1234F1Z5', contactPerson: 'Rajesh Kulkarni', email: 'sales@bharatalloys.in', phone: '+91-20-66124001', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 7, vendorRating: 4.7, deliveryPerformance: 96, qualityPerformance: 98, status: 'Active', bankName: 'HDFC Bank', accountNumber: '50200011223344', ifsc: 'HDFC0000104' },
    { vendorCode: 'VND-1002', name: 'Tata Precision Steels Pvt. Ltd.', address: 'Sector 18, Taloja MIDC', city: 'Navi Mumbai', gstin: '27AAACT5678G1Z2', contactPerson: 'Meera Deshmukh', email: 'orders@tataprecision.in', phone: '+91-22-41205500', paymentTerms: 'Net 45', creditPeriodDays: 45, leadTimeDays: 10, vendorRating: 4.8, deliveryPerformance: 95, qualityPerformance: 99, status: 'Active', bankName: 'SBI', accountNumber: '30119988776655', ifsc: 'SBIN0000452' },
    { vendorCode: 'VND-1003', name: 'Shakti Electro-Drives Corp.', address: '14 Peenya Phase II', city: 'Bengaluru', gstin: '29AAACS9012H1Z9', contactPerson: 'Suresh Nair', email: 'supply@shaktidrives.com', phone: '+91-80-28394411', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 12, vendorRating: 4.3, deliveryPerformance: 88, qualityPerformance: 94, status: 'Active', bankName: 'ICICI Bank', accountNumber: '000405112299', ifsc: 'ICIC0000004' },
    { vendorCode: 'VND-1004', name: 'Kalyani Bearings & Seals Ltd.', address: 'Bhosari Industrial Estate', city: 'Pune', gstin: '27AAACK3456J1Z1', contactPerson: 'Anil Joshi', email: 'dispatch@kalyanibearings.in', phone: '+91-20-27123344', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 5, vendorRating: 4.6, deliveryPerformance: 94, qualityPerformance: 96, status: 'Active', bankName: 'Axis Bank', accountNumber: '914020033445566', ifsc: 'UTIB0000073' },
    { vendorCode: 'VND-1005', name: 'Apex Polymer & Packaging Co.', address: 'GIDC Ankleshwar Plot 88', city: 'Ankleshwar', gstin: '24AAACA7890K1Z4', contactPerson: 'Priya Patel', email: 'b2b@apexpack.in', phone: '+91-2646-223311', paymentTerms: 'Net 15', creditPeriodDays: 15, leadTimeDays: 4, vendorRating: 4.4, deliveryPerformance: 93, qualityPerformance: 92, status: 'Active', bankName: 'Kotak Mahindra', accountNumber: '441122334455', ifsc: 'KKBK0000631' },
    { vendorCode: 'VND-1006', name: 'Deccan Copper & Winding Wires', address: 'Jeedimetla Industrial Park', city: 'Hyderabad', gstin: '36AAACD2345L1Z8', contactPerson: 'Vikram Reddy', email: 'sales@deccancopper.in', phone: '+91-40-23098877', paymentTerms: 'Net 45', creditPeriodDays: 45, leadTimeDays: 9, vendorRating: 3.9, deliveryPerformance: 79, qualityPerformance: 91, status: 'Active', bankName: 'HDFC Bank', accountNumber: '50200088776611', ifsc: 'HDFC0000512' },
    { vendorCode: 'VND-1007', name: 'Precision CNC Castings India', address: 'Ambattur Industrial Estate', city: 'Chennai', gstin: '33AAACP6789M1Z3', contactPerson: 'Karthik Subramanian', email: 'cnc@precisioncast.in', phone: '+91-44-26254400', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 14, vendorRating: 4.5, deliveryPerformance: 91, qualityPerformance: 95, status: 'Active', bankName: 'Indian Bank', accountNumber: '6011223344', ifsc: 'IDIB000A012' },
    { vendorCode: 'VND-1008', name: 'Vanguard Industrial Lubricants', address: 'Turbhe MIDC Plot D-19', city: 'Navi Mumbai', gstin: '27AAACV1122N1Z7', contactPerson: 'Neha Sharma', email: 'orders@vanguardlubes.in', phone: '+91-22-27610909', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 3, vendorRating: 4.5, deliveryPerformance: 97, qualityPerformance: 96, status: 'Active', bankName: 'ICICI Bank', accountNumber: '001105008822', ifsc: 'ICIC0000011' },
    { vendorCode: 'VND-1009', name: 'Zenith Fasteners & Hardware', address: 'Focal Point Phase V', city: 'Ludhiana', gstin: '03AAACZ3344P1Z6', contactPerson: 'Harpreet Singh', email: 'sales@zenithfasteners.in', phone: '+91-161-2671122', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 6, vendorRating: 4.1, deliveryPerformance: 86, qualityPerformance: 90, status: 'Active', bankName: 'PNB', accountNumber: '041100210009988', ifsc: 'PUNB0041100' },
    { vendorCode: 'VND-1010', name: 'Hindalco Extrusions & Sheets', address: 'Renukoot Industrial Belt', city: 'Vadodara', gstin: '24AAACH5566Q1Z2', contactPerson: 'Devendra Shah', email: 'extrusions@hindalco-sim.in', phone: '+91-265-2334455', paymentTerms: 'Net 45', creditPeriodDays: 45, leadTimeDays: 11, vendorRating: 4.6, deliveryPerformance: 92, qualityPerformance: 97, status: 'Active', bankName: 'SBI', accountNumber: '309988112233', ifsc: 'SBIN0001122' },
    { vendorCode: 'VND-1011', name: 'Siemens-Compatible Sensors & PLC', address: 'Electronic City Phase I', city: 'Bengaluru', gstin: '29AAACS7788R1Z5', contactPerson: 'Rohan Iyer', email: 'automation@sensors-sim.in', phone: '+91-80-41122334', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 15, vendorRating: 4.9, deliveryPerformance: 98, qualityPerformance: 99, status: 'Active', bankName: 'Citibank', accountNumber: '0099887766', ifsc: 'CITI0000004' },
    { vendorCode: 'VND-1012', name: 'Mahalaxmi Corrugated Boxes', address: 'Chinchwad MIDC', city: 'Pune', gstin: '27AAACM9900S1Z1', contactPerson: 'Sunita Patil', email: 'info@mahalaxmipack.in', phone: '+91-20-27451234', paymentTerms: 'Net 15', creditPeriodDays: 15, leadTimeDays: 3, vendorRating: 4.2, deliveryPerformance: 95, qualityPerformance: 89, status: 'Active', bankName: 'Bank of Baroda', accountNumber: '22330100011223', ifsc: 'BARB0CHINCH' },
    { vendorCode: 'VND-1013', name: 'Kaveri Hydraulic Valves Pvt. Ltd.', address: 'Peenya Stage III', city: 'Bengaluru', gstin: '29AAACK2211T1Z4', contactPerson: 'Prakash Rao', email: 'valves@kaverihyd.in', phone: '+91-80-28361199', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 10, vendorRating: 3.6, deliveryPerformance: 74, qualityPerformance: 85, status: 'On Hold', bankName: 'Canara Bank', accountNumber: '112233445566', ifsc: 'CNRB0001122' },
    { vendorCode: 'VND-1014', name: 'Western Gaskets & Rubber Works', address: 'Bhosari Sector 7', city: 'Pune', gstin: '27AAACW4433U1Z9', contactPerson: 'Deepak Kulkarni', email: 'sales@westerngaskets.in', phone: '+91-20-27119988', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 5, vendorRating: 4.4, deliveryPerformance: 91, qualityPerformance: 93, status: 'Active', bankName: 'HDFC Bank', accountNumber: '50200044332211', ifsc: 'HDFC0000104' },
    { vendorCode: 'VND-1015', name: 'Surya Industrial Paints & Coatings', address: 'Sanand GIDC', city: 'Ahmedabad', gstin: '24AAACS6655V1Z8', contactPerson: 'Kiran Mehta', email: 'coatings@suryapaints.in', phone: '+91-2717-244556', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 7, vendorRating: 4.0, deliveryPerformance: 84, qualityPerformance: 92, status: 'Active', bankName: 'Axis Bank', accountNumber: '916020055443322', ifsc: 'UTIB0000120' },
    { vendorCode: 'VND-1016', name: 'Narmada Calibration & MRO Tools', address: 'Govindpura Industrial Area', city: 'Bhopal', gstin: '23AAACN8877W1Z3', contactPerson: 'Alok Tiwari', email: 'mro@narmadatools.in', phone: '+91-755-2587766', paymentTerms: 'Net 30', creditPeriodDays: 30, leadTimeDays: 8, vendorRating: 4.3, deliveryPerformance: 89, qualityPerformance: 95, status: 'Active', bankName: 'SBI', accountNumber: '305544332211', ifsc: 'SBIN0001500' },
  ];

  const customers: Customer[] = [
    { customerId: 'CUST-2001', name: 'Larsen Heavy Engineering Ltd.', billingAddress: 'Powai Campus, Mumbai', shippingAddress: 'Hazira Works, Surat', city: 'Surat', gstin: '24AAACL0140P1Z8', contactPerson: 'Sanjay Kapoor', email: 'procurement@larsenheavy.in', phone: '+91-22-67525656', paymentTerms: 'Net 45', creditLimit: 15000000, creditUsed: 4200000, category: 'OEM', deliveryPreference: 'Dedicated Fleet' },
    { customerId: 'CUST-2002', name: 'Kirloskar Fluid Systems Ltd.', billingAddress: 'Yamunanagar, Nigdi, Pune', shippingAddress: 'Kirloskarwadi Plant, Sangli', city: 'Sangli', gstin: '27AAACK1122A1Z5', contactPerson: 'Abhijit Gokhale', email: 'supply@kirloskarfluid.in', phone: '+91-20-27651100', paymentTerms: 'Net 30', creditLimit: 12000000, creditUsed: 3100000, category: 'OEM', deliveryPreference: 'Express Freight' },
    { customerId: 'CUST-2003', name: 'Bharat Heavy Power Equipment', billingAddress: 'Lodhi Road, New Delhi', shippingAddress: 'BHEL Ancillary Estate, Trichy', city: 'Trichy', gstin: '33AAACB4455B1Z2', contactPerson: 'Raghavan Menon', email: 'mm@bhpe.gov.in', phone: '+91-431-2577000', paymentTerms: 'Net 60', creditLimit: 25000000, creditUsed: 8900000, category: 'Government', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2004', name: 'Thermax Energy Solutions', billingAddress: 'D-13 MIDC Chinchwad, Pune', shippingAddress: 'Savli Plant, Vadodara', city: 'Vadodara', gstin: '24AAACT8899C1Z9', contactPerson: 'Nikhil Joshi', email: 'sourcing@thermax-sim.in', phone: '+91-20-66051200', paymentTerms: 'Net 30', creditLimit: 10000000, creditUsed: 2450000, category: 'OEM', deliveryPreference: 'Dedicated Fleet' },
    { customerId: 'CUST-2005', name: 'Reliance Petrochem Maintenance', billingAddress: 'Maker Chambers IV, Mumbai', shippingAddress: 'Jamnagar Refinery Gate 4', city: 'Jamnagar', gstin: '24AAACR9900D1Z1', contactPerson: 'Amitabh Shah', email: 'spares@ril-sim.in', phone: '+91-288-6612000', paymentTerms: 'Net 45', creditLimit: 30000000, creditUsed: 11200000, category: 'OEM', deliveryPreference: 'Express Freight' },
    { customerId: 'CUST-2006', name: 'Mahindra Industrial Tractors', billingAddress: 'Kandivali East, Mumbai', shippingAddress: 'Zaheerabad Plant, Telangana', city: 'Hyderabad', gstin: '36AAACM1234E1Z4', contactPerson: 'Vivek Deshpande', email: 'parts@mahindra-sim.in', phone: '+91-40-23456789', paymentTerms: 'Net 30', creditLimit: 18000000, creditUsed: 5400000, category: 'OEM', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2007', name: 'Southern Industrial Distributors', billingAddress: 'Guindy Industrial Estate, Chennai', shippingAddress: 'Sriperumbudur Hub, Chennai', city: 'Chennai', gstin: '33AAACS5678F1Z3', contactPerson: 'Senthil Kumar', email: 'orders@southernind.in', phone: '+91-44-22501122', paymentTerms: 'Net 30', creditLimit: 6000000, creditUsed: 1850000, category: 'Distributor', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2008', name: 'Northern Engineering Agencies', billingAddress: 'Okhla Phase III, New Delhi', shippingAddress: 'Manesar Sector 8, Gurugram', city: 'Gurugram', gstin: '06AAACN3456G1Z7', contactPerson: 'Gaurav Malhotra', email: 'buy@northerneng.in', phone: '+91-124-4112233', paymentTerms: 'Net 30', creditLimit: 7500000, creditUsed: 2100000, category: 'Distributor', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2009', name: 'Gujarat Agro & Irrigation Corp', billingAddress: 'Naroda GIDC, Ahmedabad', shippingAddress: 'Mehsana Depot, Gujarat', city: 'Ahmedabad', gstin: '24AAACG7890H1Z6', contactPerson: 'Bhavesh Desai', email: 'supply@gujaratagro.in', phone: '+91-79-22813344', paymentTerms: 'Net 45', creditLimit: 5000000, creditUsed: 1200000, category: 'Distributor', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2010', name: 'Eastern Mining & Minerals Ltd.', billingAddress: 'Salt Lake Sector V, Kolkata', shippingAddress: 'Dhanbad Operations Base', city: 'Dhanbad', gstin: '20AAACE2345J1Z2', contactPerson: 'Subrata Bose', email: 'procurement@easternmining.in', phone: '+91-33-23578899', paymentTerms: 'Net 45', creditLimit: 14000000, creditUsed: 4900000, category: 'OEM', deliveryPreference: 'Dedicated Fleet' },
    { customerId: 'CUST-2011', name: 'Tata Motors Ancillary Hub', billingAddress: 'Pimpri, Pune', shippingAddress: 'Sanand Auto Park, Gujarat', city: 'Pune', gstin: '27AAACT6789K1Z8', contactPerson: 'Prashant Kulkarni', email: 'jit@tatamotors-sim.in', phone: '+91-20-66132000', paymentTerms: 'Net 30', creditLimit: 20000000, creditUsed: 6700000, category: 'OEM', deliveryPreference: 'Express Freight' },
    { customerId: 'CUST-2012', name: 'BoschRex Hydraulics India', billingAddress: 'Adugodi, Bengaluru', shippingAddress: 'Bidadi Industrial Area', city: 'Bengaluru', gstin: '29AAACB1122L1Z4', contactPerson: 'Deepa Krishnan', email: 'orders@boschrex-sim.in', phone: '+91-80-22991100', paymentTerms: 'Net 30', creditLimit: 11000000, creditUsed: 2900000, category: 'OEM', deliveryPreference: 'Customer Pickup' },
    { customerId: 'CUST-2013', name: 'Indo-Gulf Exports & Trading', billingAddress: 'Nariman Point, Mumbai', shippingAddress: 'JNPT Container Freight Station', city: 'Navi Mumbai', gstin: '27AAACI3344M1Z9', contactPerson: 'Faisal Merchant', email: 'exports@indogulf.in', phone: '+91-22-22045566', paymentTerms: 'LC 60 Days', creditLimit: 16000000, creditUsed: 5100000, category: 'Export', deliveryPreference: 'Dedicated Fleet' },
    { customerId: 'CUST-2014', name: 'Karnataka State Power Utility', billingAddress: 'Cauvery Bhavan, Bengaluru', shippingAddress: 'Bellary Thermal Station', city: 'Ballari', gstin: '29AAACK5566N1Z1', contactPerson: 'Mahesh Gowda', email: 'tenders@kspc.gov.in', phone: '+91-80-22254433', paymentTerms: 'Net 60', creditLimit: 22000000, creditUsed: 7300000, category: 'Government', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2015', name: 'Deccan Steel & Rolling Mills', billingAddress: 'MIDC Waluj, Aurangabad', shippingAddress: 'Waluj Plant Gate 2', city: 'Aurangabad', gstin: '27AAACD7788P1Z5', contactPerson: 'Amol Chavan', email: 'stores@deccansteel.in', phone: '+91-240-2554433', paymentTerms: 'Net 30', creditLimit: 8000000, creditUsed: 1950000, category: 'OEM', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2016', name: 'Apex Machinery Traders', billingAddress: 'Loha Mandi, Indore', shippingAddress: 'Pithampur Sector III', city: 'Indore', gstin: '23AAACA9900Q1Z3', contactPerson: 'Tarun Agrawal', email: 'sales@apexmachinery.in', phone: '+91-731-2467788', paymentTerms: 'Net 15', creditLimit: 4000000, creditUsed: 980000, category: 'Retailer', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2017', name: 'Kochi Marine & Port Engineering', billingAddress: 'Willingdon Island, Kochi', shippingAddress: 'Cochin Shipyard Gate B', city: 'Kochi', gstin: '32AAACK2211R1Z6', contactPerson: 'Thomas Kurian', email: 'marine@kochiship-sim.in', phone: '+91-484-2667788', paymentTerms: 'Net 45', creditLimit: 9500000, creditUsed: 2700000, category: 'OEM', deliveryPreference: 'Express Freight' },
    { customerId: 'CUST-2018', name: 'Rajasthan Cement & Infra Ltd.', billingAddress: 'MI Road, Jaipur', shippingAddress: 'Chittorgarh Clinker Unit', city: 'Chittorgarh', gstin: '08AAACR4433S1Z2', contactPerson: 'Vikram Rathore', email: 'spares@rajcement.in', phone: '+91-141-2378899', paymentTerms: 'Net 30', creditLimit: 12000000, creditUsed: 3800000, category: 'OEM', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2019', name: 'Pune Automation Integrators', billingAddress: 'Hinjewadi Phase II, Pune', shippingAddress: 'Talegaon Industrial Park', city: 'Pune', gstin: '27AAACP6655T1Z7', contactPerson: 'Sneha Kulkarni', email: 'projects@puneauto.in', phone: '+91-20-67223344', paymentTerms: 'Net 30', creditLimit: 6500000, creditUsed: 1400000, category: 'Distributor', deliveryPreference: 'Customer Pickup' },
    { customerId: 'CUST-2020', name: 'Vizag Naval & Defense Spares', billingAddress: 'Malkapuram, Visakhapatnam', shippingAddress: 'Eastern Dockyard Warehouse', city: 'Visakhapatnam', gstin: '37AAACV8877U1Z4', contactPerson: 'Capt. R. Verma', email: 'logistics@vizagdefense-sim.in', phone: '+91-891-2578899', paymentTerms: 'Net 60', creditLimit: 18000000, creditUsed: 4100000, category: 'Government', deliveryPreference: 'Express Freight' },
    { customerId: 'CUST-2021', name: 'Punjab Agritech Implements', billingAddress: 'GT Road, Jalandhar', shippingAddress: 'Kapurthala Works', city: 'Jalandhar', gstin: '03AAACP1100V1Z8', contactPerson: 'Gurpreet Gill', email: 'orders@punjabagritech.in', phone: '+91-181-2223344', paymentTerms: 'Net 30', creditLimit: 4500000, creditUsed: 1100000, category: 'Retailer', deliveryPreference: 'Standard Road' },
    { customerId: 'CUST-2022', name: 'Middle East Industrial Exports', billingAddress: 'SEEPZ Andheri East, Mumbai', shippingAddress: 'Mundra Port Export Terminal', city: 'Mundra', gstin: '24AAACM2299W1Z1', contactPerson: 'Zaid Ansari', email: 'trade@meexports.in', phone: '+91-22-28294455', paymentTerms: 'LC 45 Days', creditLimit: 24000000, creditUsed: 9400000, category: 'Export', deliveryPreference: 'Dedicated Fleet' },
  ];

  // 54 Materials across all 7 categories
  const materialSpecs: {
    code: string; desc: string; type: Material['materialType']; cat: MaterialCategory; group: string;
    uom: string; pUnit: string; plant: string; sloc: string; val: string; price: number;
    rol: number; ss: number; max: number; min: number; lt: number; abc: 'A'|'B'|'C'; fsn: 'F'|'S'|'N';
    xyz: 'X'|'Y'|'Z'; hml: 'H'|'M'|'L'; sde: 'S'|'D'|'E'; ved: 'V'|'E'|'D'; shelf: number; vnd: string; cond: string; demand: number;
    stock: number; qi?: number; blocked?: number; age?: number; expDays?: number;
  }[] = [
    // Raw Materials (14)
    { code: 'MAT-1001', desc: 'SS316 Stainless Steel Seamless Pipe 50mm', type: 'ROH', cat: 'Raw Materials', group: 'Metals & Alloys', uom: 'MTR', pUnit: 'MTR', plant: '1000', sloc: 'RM01', val: '3000', price: 1450, rol: 300, ss: 120, max: 1200, min: 150, lt: 10, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1002', cond: 'Dry Covered Rack', demand: 28, stock: 640 },
    { code: 'MAT-1002', desc: 'EN24 Alloy Steel Forged Shaft Bar 80mm', type: 'ROH', cat: 'Raw Materials', group: 'Metals & Alloys', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 320, rol: 1200, ss: 500, max: 5000, min: 600, lt: 7, abc: 'A', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'V', shelf: 1800, vnd: 'VND-1001', cond: 'Anti-Rust Oiled Bay', demand: 110, stock: 920 }, // Low stock!
    { code: 'MAT-1003', desc: 'Electrolytic Copper Winding Wire 2.5mm', type: 'ROH', cat: 'Raw Materials', group: 'Conductors', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 940, rol: 450, ss: 200, max: 1800, min: 250, lt: 9, abc: 'A', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 1095, vnd: 'VND-1006', cond: 'Climate Controlled', demand: 38, stock: 180, qi: 60 }, // Below SS!
    { code: 'MAT-1004', desc: 'Ductile Iron Pump Casing Raw Casting GG50', type: 'ROH', cat: 'Raw Materials', group: 'Castings', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '3000', price: 4800, rol: 80, ss: 35, max: 350, min: 45, lt: 14, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1007', cond: 'Heavy Pallet Yard', demand: 6, stock: 165 },
    { code: 'MAT-1005', desc: '6061-T6 Aluminum Extruded Plate 12mm', type: 'ROH', cat: 'Raw Materials', group: 'Metals & Alloys', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 410, rol: 600, ss: 250, max: 2400, min: 300, lt: 11, abc: 'B', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'E', shelf: 1800, vnd: 'VND-1010', cond: 'Dry Covered Rack', demand: 45, stock: 1120 },
    { code: 'MAT-1006', desc: 'CRGO Silicon Steel Stator Lamination Sheet', type: 'ROH', cat: 'Raw Materials', group: 'Electrical Steel', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 290, rol: 1000, ss: 400, max: 4000, min: 500, lt: 10, abc: 'A', fsn: 'F', xyz: 'X', hml: 'M', sde: 'D', ved: 'V', shelf: 1460, vnd: 'VND-1002', cond: 'Humidity <45%', demand: 85, stock: 0 }, // Stockout!
    { code: 'MAT-1007', desc: 'Viton Fluoroelastomer O-Ring Compound Sheet', type: 'ROH', cat: 'Raw Materials', group: 'Elastomers', uom: 'SQM', pUnit: 'SQM', plant: '1000', sloc: 'RM01', val: '3000', price: 2150, rol: 60, ss: 25, max: 250, min: 30, lt: 5, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'D', ved: 'E', shelf: 365, vnd: 'VND-1014', cond: 'Cool Dark Shelf', demand: 4, stock: 95, expDays: 18 }, // Expiring soon!
    { code: 'MAT-1008', desc: 'Epoxy Primer Industrial Coating Grey 20L', type: 'ROH', cat: 'Raw Materials', group: 'Chemicals', uom: 'LTR', pUnit: 'LTR', plant: '1000', sloc: 'RM01', val: '3000', price: 580, rol: 200, ss: 80, max: 800, min: 100, lt: 7, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'E', shelf: 180, vnd: 'VND-1015', cond: 'Hazmat Vent Store', demand: 18, stock: 340, expDays: 25 },
    { code: 'MAT-1009', desc: 'Brass Impeller Ingot CuZn39Pb3', type: 'ROH', cat: 'Raw Materials', group: 'Metals & Alloys', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 670, rol: 350, ss: 140, max: 1400, min: 160, lt: 8, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'M', sde: 'D', ved: 'E', shelf: 1800, vnd: 'VND-1001', cond: 'Dry Covered Rack', demand: 22, stock: 1650 }, // Overstock!
    { code: 'MAT-1010', desc: 'Cold Rolled Mild Steel Sheet 3mm', type: 'ROH', cat: 'Raw Materials', group: 'Metals & Alloys', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 92, rol: 2500, ss: 1000, max: 10000, min: 1200, lt: 6, abc: 'B', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'V', shelf: 1800, vnd: 'VND-1002', cond: 'Coil Storage Bay', demand: 210, stock: 4800 },
    { code: 'MAT-1011', desc: 'High-Density Polypropylene Granules', type: 'ROH', cat: 'Raw Materials', group: 'Polymers', uom: 'KG', pUnit: 'KG', plant: '1000', sloc: 'RM01', val: '3000', price: 145, rol: 800, ss: 300, max: 3000, min: 400, lt: 4, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'D', shelf: 730, vnd: 'VND-1005', cond: 'Dry Silo Bag', demand: 65, stock: 1250 },
    { code: 'MAT-1012', desc: 'Forged Alloy Steel Gear Blank 160mm', type: 'ROH', cat: 'Raw Materials', group: 'Forgings', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '3000', price: 1950, rol: 120, ss: 50, max: 450, min: 60, lt: 10, abc: 'A', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1001', cond: 'Heavy Pallet Yard', demand: 9, stock: 88 }, // Below ROL
    { code: 'MAT-1013', desc: 'Ceramic Mechanical Seal Face SiC', type: 'ROH', cat: 'Raw Materials', group: 'Sealing', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '3000', price: 1120, rol: 150, ss: 60, max: 600, min: 80, lt: 12, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 1095, vnd: 'VND-1004', cond: 'Dust-Free Cabinet', demand: 10, stock: 210, blocked: 14 },
    { code: 'MAT-1014', desc: 'Insulating Varnish Class-H Resin', type: 'ROH', cat: 'Raw Materials', group: 'Chemicals', uom: 'LTR', pUnit: 'LTR', plant: '1000', sloc: 'RM01', val: '3000', price: 790, rol: 100, ss: 40, max: 400, min: 50, lt: 7, abc: 'C', fsn: 'S', xyz: 'Z', hml: 'M', sde: 'D', ved: 'E', shelf: 180, vnd: 'VND-1015', cond: 'Hazmat Vent Store', demand: 7, stock: 145 },

    // Semi-Finished Goods (8)
    { code: 'MAT-2001', desc: 'Machined Pump Impeller Assembly 150mm', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Sub-Assemblies', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 6800, rol: 50, ss: 20, max: 220, min: 25, lt: 4, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1007', cond: 'WIP Rack W1', demand: 5, stock: 94 },
    { code: 'MAT-2002', desc: 'Wound 3-Phase Stator Core 15kW', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Electrical Sub-Assy', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 11400, rol: 40, ss: 15, max: 180, min: 20, lt: 5, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1095, vnd: 'VND-1003', cond: 'Dry Climate Bay', demand: 4, stock: 62 },
    { code: 'MAT-2003', desc: 'Precision Ground Rotor Shaft 45mm', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Sub-Assemblies', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 3450, rol: 60, ss: 25, max: 250, min: 30, lt: 4, abc: 'B', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'V', shelf: 1800, vnd: 'VND-1001', cond: 'Anti-Rust Rack', demand: 6, stock: 108 },
    { code: 'MAT-2004', desc: 'CNC Machined Valve Body Block', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Hydraulics', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 5200, rol: 45, ss: 20, max: 200, min: 25, lt: 6, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'D', ved: 'E', shelf: 1800, vnd: 'VND-1013', cond: 'Covered Pallet', demand: 3, stock: 38 }, // Below ROL
    { code: 'MAT-2005', desc: 'Powder-Coated Motor Housing Frame 160M', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Enclosures', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 4100, rol: 55, ss: 20, max: 220, min: 25, lt: 5, abc: 'B', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'E', shelf: 1800, vnd: 'VND-1007', cond: 'Covered Pallet', demand: 5, stock: 112 },
    { code: 'MAT-2006', desc: 'Helical Gearbox Input Pinion Set', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Transmissions', uom: 'SET', pUnit: 'SET', plant: '1000', sloc: 'RM01', val: '7900', price: 7900, rol: 35, ss: 15, max: 150, min: 18, lt: 7, abc: 'A', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1001', cond: 'Oil-Sealed Tray', demand: 3, stock: 54 },
    { code: 'MAT-2007', desc: 'Pre-Wired VFD Control PCB Module', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Electronics', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 9600, rol: 30, ss: 12, max: 120, min: 15, lt: 15, abc: 'A', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 730, vnd: 'VND-1011', cond: 'ESD Protected Bin', demand: 3, stock: 22, qi: 8 }, // Below ROL
    { code: 'MAT-2008', desc: 'Hydraulic Manifold Sub-Plate 4-Port', type: 'HALB', cat: 'Semi-Finished Goods', group: 'Hydraulics', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'RM01', val: '7900', price: 3800, rol: 40, ss: 15, max: 160, min: 20, lt: 6, abc: 'C', fsn: 'S', xyz: 'Z', hml: 'M', sde: 'D', ved: 'E', shelf: 1800, vnd: 'VND-1013', cond: 'Covered Pallet', demand: 2, stock: 210, age: 240 }, // Overstock & Ageing

    // Finished Goods (12)
    { code: 'MAT-3001', desc: 'GIM Centrifugal Process Pump 15kW (CP-150)', type: 'FERT', cat: 'Finished Goods', group: 'Industrial Pumps', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 48500, rol: 25, ss: 10, max: 100, min: 12, lt: 5, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1003', cond: 'Palletized Crate', demand: 4, stock: 58 },
    { code: 'MAT-3002', desc: 'GIM High-Pressure Multistage Pump 30kW', type: 'FERT', cat: 'Finished Goods', group: 'Industrial Pumps', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 86000, rol: 15, ss: 6, max: 60, min: 8, lt: 7, abc: 'A', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 1800, vnd: 'VND-1003', cond: 'Palletized Crate', demand: 2, stock: 29 },
    { code: 'MAT-3003', desc: 'GIM Helical Inline Geared Motor 7.5kW', type: 'FERT', cat: 'Finished Goods', group: 'Power Drives', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 36400, rol: 30, ss: 12, max: 120, min: 15, lt: 5, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1003', cond: 'Palletized Crate', demand: 4, stock: 46 },
    { code: 'MAT-3004', desc: 'GIM Hydraulic Power Pack Unit 100L', type: 'FERT', cat: 'Finished Goods', group: 'Hydraulics', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'FG01', val: '7920', price: 62000, rol: 18, ss: 8, max: 80, min: 10, lt: 6, abc: 'A', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1013', cond: 'Skid Mounted', demand: 2, stock: 14 }, // Low stock
    { code: 'MAT-3005', desc: 'GIM Smart VFD Automation Panel 22kW', type: 'FERT', cat: 'Finished Goods', group: 'Automation', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 54000, rol: 20, ss: 8, max: 80, min: 10, lt: 8, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'S', ved: 'V', shelf: 1095, vnd: 'VND-1011', cond: 'Climate Controlled', demand: 3, stock: 34 },
    { code: 'MAT-3006', desc: 'GIM Submersible Dewatering Pump 10HP', type: 'FERT', cat: 'Finished Goods', group: 'Industrial Pumps', uom: 'EA', pUnit: 'EA', plant: '3000', sloc: 'FG01', val: '7920', price: 32500, rol: 25, ss: 10, max: 110, min: 12, lt: 5, abc: 'B', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'E', ved: 'E', shelf: 1800, vnd: 'VND-1003', cond: 'Palletized Crate', demand: 3, stock: 52 },
    { code: 'MAT-3007', desc: 'GIM Rotary Screw Air Compressor 20HP', type: 'FERT', cat: 'Finished Goods', group: 'Pneumatics', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 118000, rol: 10, ss: 4, max: 40, min: 5, lt: 9, abc: 'A', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 1800, vnd: 'VND-1007', cond: 'Heavy Floor Bay', demand: 1, stock: 19 },
    { code: 'MAT-3008', desc: 'GIM Proportional Control Valve Manifold', type: 'FERT', cat: 'Finished Goods', group: 'Hydraulics', uom: 'EA', pUnit: 'EA', plant: '3000', sloc: 'FG01', val: '7920', price: 28900, rol: 20, ss: 8, max: 90, min: 10, lt: 6, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'D', ved: 'E', shelf: 1460, vnd: 'VND-1013', cond: 'Covered Shelf', demand: 2, stock: 41 },
    { code: 'MAT-3009', desc: 'GIM Flameproof Induction Motor 11kW', type: 'FERT', cat: 'Finished Goods', group: 'Power Drives', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'FG01', val: '7920', price: 44000, rol: 22, ss: 10, max: 90, min: 12, lt: 7, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1003', cond: 'Palletized Crate', demand: 3, stock: 38 },
    { code: 'MAT-3010', desc: 'GIM Slurry Transfer Heavy Pump 25kW', type: 'FERT', cat: 'Finished Goods', group: 'Industrial Pumps', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'FG01', val: '7920', price: 74500, rol: 12, ss: 5, max: 50, min: 6, lt: 8, abc: 'A', fsn: 'S', xyz: 'Z', hml: 'H', sde: 'S', ved: 'E', shelf: 1800, vnd: 'VND-1007', cond: 'Heavy Floor Bay', demand: 1, stock: 68, age: 190 }, // Overstocked!
    { code: 'MAT-3011', desc: 'GIM Digital Flow & Pressure Telemetry Skid', type: 'FERT', cat: 'Finished Goods', group: 'Automation', uom: 'EA', pUnit: 'EA', plant: '3000', sloc: 'FG01', val: '7920', price: 39200, rol: 15, ss: 6, max: 60, min: 8, lt: 10, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'S', ved: 'E', shelf: 1095, vnd: 'VND-1011', cond: 'ESD Rack', demand: 2, stock: 26 },
    { code: 'MAT-3012', desc: 'GIM Planetary Reduction Gearbox Ratio 25:1', type: 'FERT', cat: 'Finished Goods', group: 'Power Drives', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'FG01', val: '7920', price: 52800, rol: 16, ss: 6, max: 65, min: 8, lt: 8, abc: 'A', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1001', cond: 'Palletized Crate', demand: 2, stock: 27 },

    // Packaging Materials (6)
    { code: 'MAT-4001', desc: 'Heavy-Duty 7-Ply Corrugated Export Box', type: 'VERP', cat: 'Packaging Materials', group: 'Packaging', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'PK01', val: '3050', price: 185, rol: 500, ss: 200, max: 2500, min: 250, lt: 3, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'E', shelf: 730, vnd: 'VND-1012', cond: 'Dry Flat Stack', demand: 60, stock: 1420 },
    { code: 'MAT-4002', desc: 'ISPM-15 Heat-Treated Euro Wooden Pallet', type: 'VERP', cat: 'Packaging Materials', group: 'Pallets & Crates', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'PK01', val: '3050', price: 950, rol: 150, ss: 60, max: 700, min: 80, lt: 4, abc: 'C', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'E', shelf: 1095, vnd: 'VND-1012', cond: 'Covered Yard', demand: 15, stock: 310 },
    { code: 'MAT-4003', desc: 'LLDPE Industrial Stretch Wrap Film 500mm', type: 'VERP', cat: 'Packaging Materials', group: 'Packaging', uom: 'ROL', pUnit: 'ROL', plant: '2000', sloc: 'PK01', val: '3050', price: 420, rol: 100, ss: 40, max: 400, min: 50, lt: 4, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'D', shelf: 730, vnd: 'VND-1005', cond: 'Cool Dry Shelf', demand: 12, stock: 75 }, // Below ROL
    { code: 'MAT-4004', desc: 'VCI Anti-Corrosion Poly Liner Bag', type: 'VERP', cat: 'Packaging Materials', group: 'Packaging', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'PK01', val: '3050', price: 65, rol: 800, ss: 300, max: 3500, min: 400, lt: 4, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'E', shelf: 540, vnd: 'VND-1005', cond: 'Sealed Carton', demand: 80, stock: 1850 },
    { code: 'MAT-4005', desc: 'High-Density EPE Foam Cushion Insert Set', type: 'VERP', cat: 'Packaging Materials', group: 'Packaging', uom: 'SET', pUnit: 'SET', plant: '2000', sloc: 'PK01', val: '3050', price: 140, rol: 300, ss: 120, max: 1400, min: 150, lt: 4, abc: 'C', fsn: 'F', xyz: 'Y', hml: 'L', sde: 'E', ved: 'D', shelf: 1095, vnd: 'VND-1005', cond: 'Dry Rack', demand: 32, stock: 640 },
    { code: 'MAT-4006', desc: 'PET Heavy Strapping Band 19mm x 1000m', type: 'VERP', cat: 'Packaging Materials', group: 'Packaging', uom: 'ROL', pUnit: 'ROL', plant: '2000', sloc: 'PK01', val: '3050', price: 1250, rol: 40, ss: 15, max: 160, min: 20, lt: 4, abc: 'C', fsn: 'S', xyz: 'X', hml: 'M', sde: 'E', ved: 'D', shelf: 1095, vnd: 'VND-1012', cond: 'Dry Rack', demand: 4, stock: 78 },

    // Spare Parts (6)
    { code: 'MAT-5001', desc: 'SKF-Equiv Deep Groove Bearing 6312-2RS', type: 'ERSA', cat: 'Spare Parts', group: 'Bearings', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'SP01', val: '3040', price: 1850, rol: 180, ss: 70, max: 700, min: 90, lt: 5, abc: 'B', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'V', shelf: 1800, vnd: 'VND-1004', cond: 'Sealed Shelf', demand: 20, stock: 340 },
    { code: 'MAT-5002', desc: 'Taper Roller Bearing Set 32216', type: 'ERSA', cat: 'Spare Parts', group: 'Bearings', uom: 'SET', pUnit: 'SET', plant: '3000', sloc: 'SP01', val: '3040', price: 2950, rol: 80, ss: 30, max: 300, min: 40, lt: 5, abc: 'B', fsn: 'F', xyz: 'Y', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1004', cond: 'Sealed Shelf', demand: 8, stock: 54 }, // Low stock
    { code: 'MAT-5003', desc: 'Cartridge Mechanical Seal 50mm Viton', type: 'ERSA', cat: 'Spare Parts', group: 'Seals', uom: 'EA', pUnit: 'EA', plant: '3000', sloc: 'SP01', val: '3040', price: 4600, rol: 45, ss: 18, max: 180, min: 20, lt: 6, abc: 'A', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'D', ved: 'V', shelf: 730, vnd: 'VND-1014', cond: 'Dust-Free Bin', demand: 4, stock: 82 },
    { code: 'MAT-5004', desc: 'Solenoid Directional Valve 24VDC 4WE6', type: 'ERSA', cat: 'Spare Parts', group: 'Hydraulics Spares', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'SP01', val: '3040', price: 5400, rol: 30, ss: 12, max: 120, min: 15, lt: 10, abc: 'B', fsn: 'S', xyz: 'Y', hml: 'H', sde: 'S', ved: 'V', shelf: 1095, vnd: 'VND-1013', cond: 'Dry Bin', demand: 3, stock: 0 }, // Stockout!
    { code: 'MAT-5005', desc: 'Industrial Proximity Sensor M18 PNP', type: 'ERSA', cat: 'Spare Parts', group: 'Sensors', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'SP01', val: '3040', price: 1380, rol: 60, ss: 25, max: 240, min: 30, lt: 15, abc: 'C', fsn: 'F', xyz: 'X', hml: 'M', sde: 'S', ved: 'E', shelf: 1460, vnd: 'VND-1011', cond: 'ESD Tray', demand: 5, stock: 118 },
    { code: 'MAT-5006', desc: 'High-Torque Jaw Coupling Spider Element', type: 'ERSA', cat: 'Spare Parts', group: 'Couplings', uom: 'EA', pUnit: 'EA', plant: '3000', sloc: 'SP01', val: '3040', price: 890, rol: 90, ss: 35, max: 350, min: 45, lt: 5, abc: 'C', fsn: 'N', xyz: 'Z', hml: 'L', sde: 'E', ved: 'D', shelf: 730, vnd: 'VND-1014', cond: 'Cool Shelf', demand: 1, stock: 290, age: 310 }, // Dead/Non-moving stock!

    // Consumables (4)
    { code: 'MAT-6001', desc: 'ISO VG 68 Synthetic Hydraulic Oil 208L Drum', type: 'HIBE', cat: 'Consumables', group: 'Lubricants', uom: 'DRM', pUnit: 'DRM', plant: '1000', sloc: 'SP01', val: '3030', price: 24500, rol: 12, ss: 5, max: 50, min: 6, lt: 3, abc: 'B', fsn: 'F', xyz: 'X', hml: 'H', sde: 'E', ved: 'V', shelf: 730, vnd: 'VND-1008', cond: 'Spill-Bund Bay', demand: 2, stock: 24 },
    { code: 'MAT-6002', desc: 'Water-Soluble CNC Cutting Coolant 50L', type: 'HIBE', cat: 'Consumables', group: 'Coolants', uom: 'CAN', pUnit: 'CAN', plant: '1000', sloc: 'SP01', val: '3030', price: 6400, rol: 25, ss: 10, max: 100, min: 12, lt: 3, abc: 'C', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'V', shelf: 365, vnd: 'VND-1008', cond: 'Cool Store', demand: 4, stock: 42 },
    { code: 'MAT-6003', desc: 'MIG Welding Copper Coated Wire 1.2mm 15kg', type: 'HIBE', cat: 'Consumables', group: 'Welding', uom: 'SPL', pUnit: 'SPL', plant: '1000', sloc: 'SP01', val: '3030', price: 2100, rol: 50, ss: 20, max: 200, min: 25, lt: 6, abc: 'C', fsn: 'F', xyz: 'X', hml: 'M', sde: 'E', ved: 'E', shelf: 730, vnd: 'VND-1009', cond: 'Dry Cabinet', demand: 6, stock: 96 },
    { code: 'MAT-6004', desc: 'High-Temp Lithium Complex Grease 18kg', type: 'HIBE', cat: 'Consumables', group: 'Lubricants', uom: 'BCK', pUnit: 'BCK', plant: '3000', sloc: 'SP01', val: '3030', price: 4800, rol: 18, ss: 8, max: 75, min: 10, lt: 3, abc: 'C', fsn: 'S', xyz: 'Y', hml: 'M', sde: 'E', ved: 'E', shelf: 730, vnd: 'VND-1008', cond: 'Cool Store', demand: 2, stock: 34 },

    // MRO (4)
    { code: 'MAT-7001', desc: 'Carbide CNC Turning Insert CNMG120408 (Box 10)', type: 'NLAG', cat: 'MRO', group: 'Cutting Tools', uom: 'BOX', pUnit: 'BOX', plant: '1000', sloc: 'SP01', val: '3060', price: 4200, rol: 30, ss: 12, max: 120, min: 15, lt: 8, abc: 'B', fsn: 'F', xyz: 'X', hml: 'H', sde: 'D', ved: 'V', shelf: 1800, vnd: 'VND-1016', cond: 'Tool Crib', demand: 4, stock: 58 },
    { code: 'MAT-7002', desc: 'Digital Vernier Caliper 300mm IP67', type: 'NLAG', cat: 'MRO', group: 'Metrology', uom: 'EA', pUnit: 'EA', plant: '1000', sloc: 'SP01', val: '3060', price: 7800, rol: 8, ss: 3, max: 30, min: 4, lt: 8, abc: 'C', fsn: 'N', xyz: 'Z', hml: 'H', sde: 'D', ved: 'E', shelf: 1800, vnd: 'VND-1016', cond: 'Calibration Lab', demand: 0.5, stock: 16, age: 270 },
    { code: 'MAT-7003', desc: 'SS Hex Bolt M16x60 Grade 10.9 (Pack 100)', type: 'NLAG', cat: 'MRO', group: 'Fasteners', uom: 'PAK', pUnit: 'PAK', plant: '1000', sloc: 'SP01', val: '3060', price: 1150, rol: 80, ss: 30, max: 350, min: 40, lt: 6, abc: 'C', fsn: 'F', xyz: 'X', hml: 'L', sde: 'E', ved: 'E', shelf: 1800, vnd: 'VND-1009', cond: 'Hardware Bin', demand: 10, stock: 165 },
    { code: 'MAT-7004', desc: 'Industrial Thermal Imaging Camera Check Kit', type: 'NLAG', cat: 'MRO', group: 'Diagnostics', uom: 'EA', pUnit: 'EA', plant: '2000', sloc: 'SP01', val: '3060', price: 34500, rol: 3, ss: 1, max: 10, min: 2, lt: 12, abc: 'B', fsn: 'N', xyz: 'Z', hml: 'H', sde: 'S', ved: 'D', shelf: 1800, vnd: 'VND-1016', cond: 'Secure Locker', demand: 0.2, stock: 4 },
  ];

  const materials: Material[] = materialSpecs.map((s, idx) => ({
    materialNumber: s.code,
    description: s.desc,
    materialType: s.type,
    category: s.cat,
    materialGroup: s.group,
    baseUom: s.uom,
    purchasingUnit: s.pUnit,
    plantCode: s.plant,
    storageLocation: s.sloc,
    valuationClass: s.val,
    standardPrice: s.price,
    movingAveragePrice: Math.round(s.price * 0.98),
    reorderLevel: s.rol,
    safetyStock: s.ss,
    maximumStock: s.max,
    minimumStock: s.min,
    leadTimeDays: s.lt,
    abcClass: s.abc,
    fsnClass: s.fsn,
    xyzClass: s.xyz,
    hmlClass: s.hml,
    sdeClass: s.sde,
    vedClass: s.ved,
    batchNumber: `B26${String(idx + 101).padStart(3, '0')}`,
    shelfLifeDays: s.shelf,
    preferredVendorCode: s.vnd,
    storageConditions: s.cond,
    dailyDemandAvg: s.demand,
  }));

  const addDays = (base: string, days: number) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const today = '2026-11-30';

  const inventory: InventoryRecord[] = materialSpecs.map((s, idx) => ({
    id: `INV-${String(idx + 1).padStart(3, '0')}`,
    materialNumber: s.code,
    plantCode: s.plant,
    storageLocation: s.sloc,
    unrestrictedStock: s.stock,
    qualityInspectionStock: s.qi ?? 0,
    blockedStock: s.blocked ?? 0,
    reservedStock: Math.min(Math.floor(s.stock * 0.12), s.stock),
    inTransitStock: s.stock < s.rol ? Math.round(s.rol * 0.5) : 0,
    batchNumber: `B26${String(idx + 101).padStart(3, '0')}`,
    expiryDate: s.expDays ? addDays(today, s.expDays) : addDays(today, s.shelf),
    lastMovementDate: addDays(today, -(s.age ? Math.min(s.age, 250) : (idx % 12) + 1)),
    ageDays: s.age ?? (idx % 35) + 5,
  }));

  // 32 Purchase Requisitions
  const prStatuses: PurchaseRequisition['approvalStatus'][] = [
    'Approved', 'Approved', 'Pending Approval', 'Submitted', 'Approved', 'Draft', 'Rejected', 'Approved',
  ];
  const purchaseRequisitions: PurchaseRequisition[] = Array.from({ length: 32 }, (_, i) => {
    const mat = materials[i % 24];
    const status = i < 16 ? 'Approved' : prStatuses[i % prStatuses.length];
    const qty = Math.max(mat.reorderLevel, Math.round(mat.dailyDemandAvg * 14));
    return {
      prNumber: `PR-${100001 + i}`,
      documentDate: addDays(today, -(35 - i)),
      materialNumber: mat.materialNumber,
      materialDescription: mat.description,
      quantity: qty,
      unit: mat.baseUom,
      deliveryDate: addDays(today, 10 + (i % 15)),
      plantCode: mat.plantCode,
      storageLocation: mat.storageLocation,
      purchasingGroup: i % 3 === 0 ? 'PG1' : i % 3 === 1 ? 'PG2' : 'PG3',
      estimatedPrice: mat.standardPrice,
      accountAssignment: i % 5 === 0 ? 'Cost Centre' : i % 7 === 0 ? 'Production Order' : 'Stock',
      costCentre: i % 5 === 0 ? 'CC-4100-PROD' : 'CC-1000-INV',
      requester: i % 2 === 0 ? 'Rohan Patil (Inventory)' : 'Ananya Rao (Production)',
      approvalStatus: status,
      linkedRfqNumber: i < 12 ? `RFQ-${600001 + i}` : undefined,
      linkedPoNumber: i < 10 ? `PO-${4500001 + i}` : undefined,
      notes: status === 'Pending Approval' ? 'Urgent replenishment against MRP shortage' : undefined,
    };
  });

  // 12 RFQs + 30 Vendor Quotations
  const rfqs: RFQ[] = Array.from({ length: 12 }, (_, i) => {
    const pr = purchaseRequisitions[i];
    const v1 = vendors[i % vendors.length].vendorCode;
    const v2 = vendors[(i + 2) % vendors.length].vendorCode;
    const v3 = vendors[(i + 5) % vendors.length].vendorCode;
    return {
      rfqNumber: `RFQ-${600001 + i}`,
      createdDate: addDays(today, -(28 - i)),
      prNumber: pr.prNumber,
      materialNumber: pr.materialNumber,
      materialDescription: pr.materialDescription,
      quantity: pr.quantity,
      unit: pr.unit,
      plantCode: pr.plantCode,
      deadlineDate: addDays(today, 5 + (i % 7)),
      invitedVendorCodes: [v1, v2, v3],
      status: i < 8 ? 'Awarded' : i < 10 ? 'Quotations Received' : 'Sent',
      awardedVendorCode: i < 8 ? v1 : undefined,
      linkedPoNumber: i < 8 ? `PO-${4500001 + i}` : undefined,
    };
  });

  const vendorQuotations: VendorQuotation[] = [];
  rfqs.slice(0, 10).forEach((rfq, rIdx) => {
    const mat = materials.find((m) => m.materialNumber === rfq.materialNumber) ?? materials[0];
    rfq.invitedVendorCodes.forEach((vCode, vIdx) => {
      const vnd = vendors.find((v) => v.vendorCode === vCode) ?? vendors[0];
      const variance = vIdx === 0 ? 0.96 : vIdx === 1 ? 1.03 : 1.07;
      const qPrice = Math.round(mat.standardPrice * variance);
      const freight = Math.round(rfq.quantity * qPrice * (0.02 + vIdx * 0.01));
      vendorQuotations.push({
        id: `QT-${rIdx + 1}-${vIdx + 1}`,
        rfqNumber: rfq.rfqNumber,
        vendorCode: vnd.vendorCode,
        vendorName: vnd.name,
        quotedPrice: qPrice,
        deliveryDays: vnd.leadTimeDays + vIdx * 2,
        paymentTerms: vnd.paymentTerms,
        qualityRating: vnd.qualityPerformance,
        reliabilityScore: vnd.deliveryPerformance,
        transportationCost: freight,
        totalProcurementCost: rfq.quantity * qPrice + freight,
        submittedDate: addDays(rfq.createdDate, 2),
        status: rIdx < 8 && vIdx === 0 ? 'Selected' : 'Received',
      });
    });
  });

  // 22 Purchase Orders
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 22 }, (_, i) => {
    const mat = materials[i % 24];
    const vnd = vendors.find((v) => v.vendorCode === mat.preferredVendorCode) ?? vendors[i % vendors.length];
    const qty = Math.max(20, Math.round(mat.reorderLevel * 0.8));
    const unitPrice = Math.round(mat.standardPrice * (0.97 + (i % 4) * 0.01));
    const freight = Math.round(qty * unitPrice * 0.025);
    const subtotal = qty * unitPrice + freight;
    const gstAmount = Math.round(subtotal * 0.18);
    const isReceived = i < 12;
    const isPartial = i >= 12 && i < 15;
    const isPending = i >= 18;
    return {
      poNumber: `PO-${4500001 + i}`,
      documentDate: addDays(today, -(26 - i)),
      vendorCode: vnd.vendorCode,
      vendorName: vnd.name,
      materialNumber: mat.materialNumber,
      materialDescription: mat.description,
      quantity: qty,
      receivedQuantity: isReceived ? qty : isPartial ? Math.round(qty * 0.5) : 0,
      unit: mat.baseUom,
      unitPrice,
      plantCode: mat.plantCode,
      storageLocation: mat.storageLocation,
      deliveryDate: addDays(today, i < 14 ? -(5 - (i % 4)) : 4 + (i % 10)),
      paymentTerms: vnd.paymentTerms,
      freightCharges: freight,
      gstPercent: 18,
      gstAmount,
      totalPoValue: subtotal + gstAmount,
      approvalStatus: isPending ? 'Pending Approval' : 'Approved',
      releaseStatus: isReceived ? 'Fully Received' : isPartial ? 'Partially Received' : isPending ? 'Not Released' : 'Released',
      linkedPrNumber: i < 10 ? `PR-${100001 + i}` : undefined,
      linkedRfqNumber: i < 8 ? `RFQ-${600001 + i}` : undefined,
    };
  });

  // 14 Goods Receipts + Material Documents
  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 14).map((po, i) => ({
    grNumber: `GR-${500001 + i}`,
    materialDocNumber: `MATDOC-${5000001 + i}`,
    poNumber: po.poNumber,
    vendorCode: po.vendorCode,
    materialNumber: po.materialNumber,
    materialDescription: po.materialDescription,
    orderedQuantity: po.quantity,
    receivedQuantity: po.receivedQuantity || po.quantity,
    damagedQuantity: i === 3 ? 2 : 0,
    rejectedQuantity: i === 5 ? 3 : 0,
    acceptedQuantity: (po.receivedQuantity || po.quantity) - (i === 3 ? 2 : 0) - (i === 5 ? 3 : 0),
    batchNumber: `B26${String(101 + i).padStart(3, '0')}`,
    plantCode: po.plantCode,
    storageLocation: po.storageLocation,
    postingDate: addDays(po.documentDate, 5),
    grType: i >= 12 ? 'Partial' : 'Full',
    postedBy: 'Arjun Mehta (Inventory)',
  }));

  const materialDocuments: MaterialDocument[] = [
    ...goodsReceipts.map((gr, i) => ({
      docNumber: gr.materialDocNumber,
      movementType: '101' as const,
      movementDescription: 'Goods Receipt against PO',
      materialNumber: gr.materialNumber,
      materialDescription: gr.materialDescription,
      quantity: gr.acceptedQuantity,
      unit: 'EA',
      plantCode: gr.plantCode,
      storageLocation: gr.storageLocation,
      referenceDoc: gr.poNumber,
      batchNumber: gr.batchNumber,
      postingDate: gr.postingDate,
      postedBy: gr.postedBy,
      value: gr.acceptedQuantity * (materials.find((m) => m.materialNumber === gr.materialNumber)?.standardPrice ?? 1000),
    })),
    { docNumber: 'MATDOC-5000015', movementType: '261', movementDescription: 'Goods Issue to Production Order', materialNumber: 'MAT-1002', materialDescription: 'EN24 Alloy Steel Forged Shaft Bar 80mm', quantity: 140, unit: 'KG', plantCode: '1000', storageLocation: 'RM01', referenceDoc: 'PROD-100001', batchNumber: 'B26102', postingDate: addDays(today, -6), postedBy: 'Vikram Singh (Production)', value: 44800 },
    { docNumber: 'MATDOC-5000016', movementType: '301', movementDescription: 'Plant-to-Plant Transfer', materialNumber: 'MAT-3001', materialDescription: 'GIM Centrifugal Process Pump 15kW (CP-150)', quantity: 10, unit: 'EA', plantCode: '1000', storageLocation: 'FG01', targetPlantCode: '2000', targetStorageLocation: 'FG01', referenceDoc: 'STO-8801', batchNumber: 'B26123', postingDate: addDays(today, -4), postedBy: 'Arjun Mehta (Inventory)', value: 485000 },
    { docNumber: 'MATDOC-5000017', movementType: '201', movementDescription: 'Goods Issue to Cost Centre', materialNumber: 'MAT-6001', materialDescription: 'ISO VG 68 Synthetic Hydraulic Oil 208L Drum', quantity: 2, unit: 'DRM', plantCode: '1000', storageLocation: 'SP01', costCentre: 'CC-4100-PROD', batchNumber: 'B26147', postingDate: addDays(today, -3), postedBy: 'Arjun Mehta (Inventory)', value: 49000 },
    { docNumber: 'MATDOC-5000018', movementType: '311', movementDescription: 'Storage Location Transfer', materialNumber: 'MAT-4001', materialDescription: 'Heavy-Duty 7-Ply Corrugated Export Box', quantity: 120, unit: 'EA', plantCode: '2000', storageLocation: 'PK01', targetPlantCode: '2000', targetStorageLocation: 'FG01', batchNumber: 'B26135', postingDate: addDays(today, -2), postedBy: 'Karthik Nair (Warehouse)', value: 22200 },
    { docNumber: 'MATDOC-5000019', movementType: '551', movementDescription: 'Scrapping of Damaged Material', materialNumber: 'MAT-1013', materialDescription: 'Ceramic Mechanical Seal Face SiC', quantity: 4, unit: 'EA', plantCode: '1000', storageLocation: 'RM01', costCentre: 'CC-9000-SCRAP', batchNumber: 'B26113', postingDate: addDays(today, -1), postedBy: 'Priya Menon (Quality)', value: 4480 },
  ];

  // 12 Vendor Invoices (with intentional mismatches for MIRO 3-way match demo)
  const vendorInvoices: VendorInvoice[] = goodsReceipts.slice(0, 12).map((gr, i) => {
    const po = purchaseOrders.find((p) => p.poNumber === gr.poNumber)!;
    const invQty = i === 4 ? gr.acceptedQuantity + 5 : gr.acceptedQuantity;
    const invPrice = i === 7 ? Math.round(po.unitPrice * 1.08) : po.unitPrice;
    const subtotal = invQty * invPrice;
    const gstAmount = Math.round(subtotal * 0.18);
    const qVar = invQty - gr.acceptedQuantity;
    const pVar = invPrice - po.unitPrice;
    const matchStatus: VendorInvoice['matchStatus'] =
      qVar !== 0 && pVar !== 0 ? 'Both Mismatch' : qVar !== 0 ? 'Quantity Mismatch' : pVar !== 0 ? 'Price Mismatch' : 'Matched';
    return {
      invoiceNumber: `INV-${5100001 + i}`,
      vendorInvoiceRef: `VINV-2026-${880 + i}`,
      poNumber: po.poNumber,
      grNumber: gr.grNumber,
      vendorCode: po.vendorCode,
      vendorName: po.vendorName,
      materialNumber: po.materialNumber,
      poQuantity: po.quantity,
      grQuantity: gr.acceptedQuantity,
      invoicedQuantity: invQty,
      poUnitPrice: po.unitPrice,
      invoicedUnitPrice: invPrice,
      subtotal,
      gstAmount,
      totalInvoiceAmount: subtotal + gstAmount,
      quantityVariance: qVar,
      priceVariance: pVar,
      matchStatus,
      approvalStatus: matchStatus === 'Matched' ? 'Approved' : 'Pending Approval',
      postingDate: addDays(gr.postingDate, 2),
    };
  });

  // Storage Bins & Warehouse Tasks
  const storageBins: StorageBin[] = [
    { binCode: 'WH1-A01-01', warehouseNumber: 'WH1', storageType: 'High-Bay Racking (001)', storageSection: 'Raw Alloy Zone', activityArea: 'AA-INB', maxCapacity: 1500, occupiedCapacity: 920, materialNumber: 'MAT-1002', quantity: 920, handlingUnit: 'HU-80001', batchNumber: 'B26102', strategy: 'FIFO' },
    { binCode: 'WH1-A01-02', warehouseNumber: 'WH1', storageType: 'High-Bay Racking (001)', storageSection: 'Raw Pipe Zone', activityArea: 'AA-INB', maxCapacity: 1200, occupiedCapacity: 640, materialNumber: 'MAT-1001', quantity: 640, handlingUnit: 'HU-80002', batchNumber: 'B26101', strategy: 'FIFO' },
    { binCode: 'WH1-B02-01', warehouseNumber: 'WH1', storageType: 'Climate Zone (002)', storageSection: 'Conductors & Seals', activityArea: 'AA-INB', maxCapacity: 500, occupiedCapacity: 180, materialNumber: 'MAT-1003', quantity: 180, handlingUnit: 'HU-80003', batchNumber: 'B26103', strategy: 'FEFO', expiryDate: addDays(today, 18) },
    { binCode: 'WH1-B02-02', warehouseNumber: 'WH1', storageType: 'Hazmat Vent (003)', storageSection: 'Elastomers & Resins', activityArea: 'AA-PUT', maxCapacity: 300, occupiedCapacity: 95, materialNumber: 'MAT-1007', quantity: 95, handlingUnit: 'HU-80004', batchNumber: 'B26107', strategy: 'FEFO', expiryDate: addDays(today, 18) },
    { binCode: 'WH1-C01-01', warehouseNumber: 'WH1', storageType: 'WIP Staging (004)', storageSection: 'Pump Sub-Assy', activityArea: 'AA-PROD', maxCapacity: 250, occupiedCapacity: 94, materialNumber: 'MAT-2001', quantity: 94, handlingUnit: 'HU-80005', batchNumber: 'B26115', strategy: 'FIFO' },
    { binCode: 'WH1-C01-02', warehouseNumber: 'WH1', storageType: 'ESD Rack (005)', storageSection: 'Electronics & VFD', activityArea: 'AA-PROD', maxCapacity: 150, occupiedCapacity: 22, materialNumber: 'MAT-2007', quantity: 22, handlingUnit: 'HU-80006', batchNumber: 'B26121', strategy: 'FIFO' },
    { binCode: 'WH1-D01-01', warehouseNumber: 'WH1', storageType: 'Heavy Pallet (006)', storageSection: 'Castings Yard', activityArea: 'AA-OUT', maxCapacity: 400, occupiedCapacity: 165, materialNumber: 'MAT-1004', quantity: 165, handlingUnit: 'HU-80007', batchNumber: 'B26104', strategy: 'FIFO' },
    { binCode: 'WH1-D01-02', warehouseNumber: 'WH1', storageType: 'Spares Carousel (007)', storageSection: 'Bearings & Tools', activityArea: 'AA-OUT', maxCapacity: 700, occupiedCapacity: 340, materialNumber: 'MAT-5001', quantity: 340, handlingUnit: 'HU-80008', batchNumber: 'B26141', strategy: 'FIFO' },
    { binCode: 'WH2-F01-01', warehouseNumber: 'WH2', storageType: 'FG Dispatch Bay (010)', storageSection: 'Centrifugal Pumps', activityArea: 'AA-OUT', maxCapacity: 120, occupiedCapacity: 58, materialNumber: 'MAT-3001', quantity: 58, handlingUnit: 'HU-80009', batchNumber: 'B26123', strategy: 'FIFO' },
    { binCode: 'WH2-F01-02', warehouseNumber: 'WH2', storageType: 'FG Dispatch Bay (010)', storageSection: 'Geared Motors', activityArea: 'AA-OUT', maxCapacity: 120, occupiedCapacity: 46, materialNumber: 'MAT-3003', quantity: 46, handlingUnit: 'HU-80010', batchNumber: 'B26125', strategy: 'FIFO' },
    { binCode: 'WH2-F02-01', warehouseNumber: 'WH2', storageType: 'FG Dispatch Bay (010)', storageSection: 'VFD Panels', activityArea: 'AA-OUT', maxCapacity: 80, occupiedCapacity: 34, materialNumber: 'MAT-3005', quantity: 34, handlingUnit: 'HU-80011', batchNumber: 'B26127', strategy: 'FIFO' },
    { binCode: 'WH2-P01-01', warehouseNumber: 'WH2', storageType: 'Packaging Mezzanine (012)', storageSection: 'Export Cartons', activityArea: 'AA-PACK', maxCapacity: 2500, occupiedCapacity: 1420, materialNumber: 'MAT-4001', quantity: 1420, handlingUnit: 'HU-80012', batchNumber: 'B26135', strategy: 'FIFO' },
    { binCode: 'WH2-STG-01', warehouseNumber: 'WH2', storageType: 'Outbound Staging (902)', storageSection: 'Dock Gate 1', activityArea: 'AA-STG', maxCapacity: 200, occupiedCapacity: 45, quantity: 45, strategy: 'FIFO' },
    { binCode: 'WH1-GR-ZONE', warehouseNumber: 'WH1', storageType: 'Goods Receipt Zone (901)', storageSection: 'Inbound Dock', activityArea: 'AA-GR', maxCapacity: 500, occupiedCapacity: 110, quantity: 110, strategy: 'FIFO' },
  ];

  const warehouseTasks: WarehouseTask[] = [
    { taskNumber: 'WT-300001', warehouseOrderNumber: 'WO-9001', warehouseNumber: 'WH1', taskType: 'Putaway', materialNumber: 'MAT-1001', materialDescription: 'SS316 Stainless Steel Seamless Pipe 50mm', quantity: 120, sourceBin: 'WH1-GR-ZONE', destinationBin: 'WH1-A01-02', handlingUnit: 'HU-80002', batchNumber: 'B26101', referenceDoc: 'GR-500001', assignedTo: 'Ramesh Pawar', priority: 'High', status: 'Open', createdAt: addDays(today, -1), barcode: 'GIM-MAT1001-B26101' },
    { taskNumber: 'WT-300002', warehouseOrderNumber: 'WO-9002', warehouseNumber: 'WH2', taskType: 'Picking', materialNumber: 'MAT-3001', materialDescription: 'GIM Centrifugal Process Pump 15kW (CP-150)', quantity: 6, sourceBin: 'WH2-F01-01', destinationBin: 'WH2-STG-01', handlingUnit: 'HU-80009', batchNumber: 'B26123', referenceDoc: 'DEL-800014', assignedTo: 'Suresh Jadhav', priority: 'High', status: 'In Progress', createdAt: today, barcode: 'GIM-MAT3001-B26123' },
    { taskNumber: 'WT-300003', warehouseOrderNumber: 'WO-9002', warehouseNumber: 'WH2', taskType: 'Packing', materialNumber: 'MAT-3003', materialDescription: 'GIM Helical Inline Geared Motor 7.5kW', quantity: 8, sourceBin: 'WH2-F01-02', destinationBin: 'WH2-P01-01', handlingUnit: 'HU-80010', batchNumber: 'B26125', referenceDoc: 'DEL-800015', assignedTo: 'Kiran Bhosale', priority: 'Medium', status: 'Open', createdAt: today, barcode: 'GIM-MAT3003-B26125' },
    { taskNumber: 'WT-300004', warehouseOrderNumber: 'WO-9003', warehouseNumber: 'WH1', taskType: 'Bin-to-Bin', materialNumber: 'MAT-1007', materialDescription: 'Viton Fluoroelastomer O-Ring Compound Sheet', quantity: 20, sourceBin: 'WH1-B02-02', destinationBin: 'WH1-B02-01', handlingUnit: 'HU-80004', batchNumber: 'B26107', assignedTo: 'Ramesh Pawar', priority: 'Low', status: 'Completed', createdAt: addDays(today, -2), barcode: 'GIM-MAT1007-B26107' },
    { taskNumber: 'WT-300005', warehouseOrderNumber: 'WO-9004', warehouseNumber: 'WH2', taskType: 'Staging', materialNumber: 'MAT-3005', materialDescription: 'GIM Smart VFD Automation Panel 22kW', quantity: 4, sourceBin: 'WH2-F02-01', destinationBin: 'WH2-STG-01', handlingUnit: 'HU-80011', batchNumber: 'B26127', referenceDoc: 'DEL-800013', assignedTo: 'Suresh Jadhav', priority: 'High', status: 'Completed', createdAt: addDays(today, -1), barcode: 'GIM-MAT3005-B26127' },
    { taskNumber: 'WT-300006', warehouseOrderNumber: 'WO-9005', warehouseNumber: 'WH2', taskType: 'Dispatch', materialNumber: 'MAT-3001', materialDescription: 'GIM Centrifugal Process Pump 15kW (CP-150)', quantity: 5, sourceBin: 'WH2-STG-01', destinationBin: 'DOCK-SP20', handlingUnit: 'HU-80009', batchNumber: 'B26123', referenceDoc: 'SHP-700012', assignedTo: 'Kiran Bhosale', priority: 'High', status: 'Completed', createdAt: addDays(today, -2), barcode: 'GIM-MAT3001-B26123' },
  ];

  // Vehicles
  const vehicles: Vehicle[] = [
    { vehicleNumber: 'TRK-MH12-01', vehicleType: '32ft MXL Truck', capacityTons: 18, registrationNumber: 'MH-12-PQ-4410', driverName: 'Santosh Shinde', driverPhone: '+91-9822011223', fuelType: 'Diesel', status: 'In Transit', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-MH12-02', vehicleType: '20ft Container', capacityTons: 10, registrationNumber: 'MH-12-RS-7812', driverName: 'Mahesh Kale', driverPhone: '+91-9822022334', fuelType: 'Diesel', status: 'In Transit', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-MH14-03', vehicleType: '14ft LCV', capacityTons: 4.5, registrationNumber: 'MH-14-AB-3321', driverName: 'DineshMore', driverPhone: '+91-9822033445', fuelType: 'CNG', status: 'Available', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-MH43-04', vehicleType: 'Flatbed Trailer', capacityTons: 28, registrationNumber: 'MH-43-CD-9091', driverName: 'Raju Yadav', driverPhone: '+91-9822044556', fuelType: 'Diesel', status: 'Assigned', maintenanceStatus: 'Due Soon' },
    { vehicleNumber: 'TRK-KA01-05', vehicleType: '20ft Container', capacityTons: 10, registrationNumber: 'KA-01-EF-5512', driverName: 'Manjunath K', driverPhone: '+91-9845055667', fuelType: 'Diesel', status: 'In Transit', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-MH04-06', vehicleType: '32ft MXL Truck', capacityTons: 18, registrationNumber: 'MH-04-GH-2209', driverName: 'Prakash Sawant', driverPhone: '+91-9822066778', fuelType: 'Diesel', status: 'Available', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-MH12-07', vehicleType: '14ft LCV', capacityTons: 4.5, registrationNumber: 'MH-12-JK-1190', driverName: 'Ganesh Patil', driverPhone: '+91-9822077889', fuelType: 'Electric', status: 'Available', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-GJ05-08', vehicleType: '20ft Container', capacityTons: 10, registrationNumber: 'GJ-05-LM-8834', driverName: 'Nitin Solanki', driverPhone: '+91-9825088990', fuelType: 'Diesel', status: 'In Transit', maintenanceStatus: 'Optimal' },
    { vehicleNumber: 'TRK-TN09-09', vehicleType: '32ft MXL Truck', capacityTons: 18, registrationNumber: 'TN-09-NP-6643', driverName: 'Murugan S', driverPhone: '+91-9840099001', fuelType: 'Diesel', status: 'Maintenance', maintenanceStatus: 'Under Service' },
    { vehicleNumber: 'TRK-MH14-10', vehicleType: 'Flatbed Trailer', capacityTons: 25, registrationNumber: 'MH-14-QR-4129', driverName: 'Balaji Pawar', driverPhone: '+91-9822000112', fuelType: 'Diesel', status: 'Available', maintenanceStatus: 'Optimal' },
  ];

  // 22 Sales Orders, 15 Outbound Deliveries, 12 Billing Documents
  const fgMaterials = materials.filter((m) => m.materialType === 'FERT');
  const salesOrders: SalesOrder[] = Array.from({ length: 22 }, (_, i) => {
    const cust = customers[i % customers.length];
    const mat = fgMaterials[i % fgMaterials.length];
    const qty = 2 + (i % 6);
    const sellingPrice = Math.round(mat.standardPrice * 1.28);
    const status: SalesOrder['orderStatus'] =
      i < 10 ? 'Invoiced' : i < 13 ? 'Goods Issued' : i < 15 ? 'Delivery Created' : i < 19 ? 'Confirmed' : 'Created';
    return {
      salesOrderNumber: `SO-${100001 + i}`,
      orderDate: addDays(today, -(24 - i)),
      customerId: cust.customerId,
      customerName: cust.name,
      materialNumber: mat.materialNumber,
      materialDescription: mat.description,
      quantity: qty,
      sellingPrice,
      totalValue: qty * sellingPrice,
      deliveryDate: addDays(today, i < 10 ? -(10 - i) : 3 + (i % 10)),
      shippingPoint: mat.plantCode === '1000' ? 'SP10' : 'SP20',
      plantCode: mat.plantCode,
      paymentTerms: cust.paymentTerms,
      atpConfirmed: i < 19,
      inventoryReserved: i < 19,
      orderStatus: status,
      linkedDeliveryNumber: i < 15 ? `DEL-${800001 + i}` : undefined,
      linkedInvoiceNumber: i < 10 ? `BILL-${900001 + i}` : undefined,
    };
  });

  const outboundDeliveries: OutboundDelivery[] = salesOrders.slice(0, 15).map((so, i) => ({
    deliveryNumber: `DEL-${800001 + i}`,
    salesOrderNumber: so.salesOrderNumber,
    customerId: so.customerId,
    customerName: so.customerName,
    materialNumber: so.materialNumber,
    materialDescription: so.materialDescription,
    deliveryQuantity: so.quantity,
    pickedQuantity: i < 13 ? so.quantity : 0,
    packed: i < 13,
    pgiPosted: i < 13,
    shippingPoint: so.shippingPoint,
    plantCode: so.plantCode,
    storageLocation: 'FG01',
    plannedDeliveryDate: so.deliveryDate,
    status: i < 8 ? 'Delivered' : i < 13 ? 'In Transit' : i === 13 ? 'Picking' : 'Created',
    linkedShipmentId: `SHP-${700001 + i}`,
  }));

  const billingDocuments: BillingDocument[] = salesOrders.slice(0, 12).map((so, i) => {
    const netValue = so.totalValue;
    const discountAmount = i % 3 === 0 ? Math.round(netValue * 0.03) : 0;
    const freightAmount = 4500 + (i % 5) * 1800;
    const taxable = netValue - discountAmount + freightAmount;
    const gstAmount = Math.round(taxable * 0.18);
    return {
      billingNumber: `BILL-${900001 + i}`,
      deliveryNumber: `DEL-${800001 + i}`,
      salesOrderNumber: so.salesOrderNumber,
      customerId: so.customerId,
      customerName: so.customerName,
      materialNumber: so.materialNumber,
      quantity: so.quantity,
      netValue,
      discountAmount,
      freightAmount,
      gstAmount,
      totalInvoiceAmount: taxable + gstAmount,
      billingDate: addDays(so.orderDate, 4),
      paymentStatus: i < 7 ? 'Paid' : i < 10 ? 'Partially Paid' : i === 10 ? 'Overdue' : 'Pending',
    };
  });

  // 16 Shipments
  const shipStatuses: ShipmentStatus[] = [
    'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered',
    'Delayed', 'In Transit', 'Delayed', 'Out for Delivery', 'At Transit Hub', 'Picked Up', 'Vehicle Assigned', 'Planned',
  ];
  const transporters = ['BlueDart Surface Express', 'TCI Freight Logistics', 'Gati-KWE Supply Chain', 'Rivigo Relay Fleet'];
  const routes = [
    { src: 'Pune Plant 1000', dst: 'Surat Hazira', km: 410, route: 'NH-48 Western Express' },
    { src: 'Mumbai DC 2000', dst: 'Bengaluru Peenya', km: 980, route: 'NH-48 Pune-Belagavi Corridor' },
    { src: 'Pune Plant 1000', dst: 'Chennai Sriperumbudur', km: 1180, route: 'NH-48 Golden Quad' },
    { src: 'Mumbai DC 2000', dst: 'Ahmedabad Naroda', km: 525, route: 'NE-1 Gujarat Corridor' },
    { src: 'Bengaluru WH 3000', dst: 'Hyderabad Zaheerabad', km: 575, route: 'NH-44 Deccan Highway' },
  ];

  const shipments: Shipment[] = Array.from({ length: 16 }, (_, i) => {
    const status = shipStatuses[i];
    const r = routes[i % routes.length];
    const v = vehicles[i % vehicles.length];
    const so = salesOrders[i % salesOrders.length];
    const del = outboundDeliveries[i % outboundDeliveries.length];
    const dist = r.km + (i % 4) * 35;
    const freightCost = Math.round(dist * (28 + (i % 3) * 4));
    return {
      shipmentId: `SHP-${700001 + i}`,
      salesOrderNumber: so.salesOrderNumber,
      deliveryNumber: del.deliveryNumber,
      sourceLocation: r.src,
      destination: r.dst,
      distanceKm: dist,
      transporter: transporters[i % transporters.length],
      vehicleNumber: v.vehicleNumber,
      driverName: v.driverName,
      dispatchDate: addDays(today, -(14 - i)),
      expectedDeliveryDate: addDays(today, -(11 - i)),
      actualDeliveryDate: status === 'Delivered' ? addDays(today, -(11 - i)) : undefined,
      freightCost,
      totalUnits: del.deliveryQuantity,
      loadUtilizationPct: 72 + (i % 24),
      status,
      routeName: r.route,
      currentCheckpoint:
        status === 'Delivered'
          ? `POD Signed at ${r.dst}`
          : status === 'Delayed'
            ? 'Highway Weather / Toll Congestion Delay (+8h)'
            : status === 'In Transit'
              ? 'Kolhapur Toll Plaza Checkpoint'
              : status === 'At Transit Hub'
                ? 'Hub Cross-Dock Sorting Bay'
                : status === 'Out for Delivery'
                  ? `Last-Mile Approach ${r.dst}`
                  : 'Scheduled at Dispatch Gate',
    };
  });

  // Work Centres, BOMs, 12 Production Orders
  const workCentres: WorkCentre[] = [
    { code: 'WC-CNC01', name: '5-Axis CNC Machining Centre', plantCode: '1000', capacityHoursPerDay: 20, utilizedHoursPerDay: 16.5, hourlyRate: 1850 },
    { code: 'WC-WND01', name: 'Automated Copper Stator Winding', plantCode: '1000', capacityHoursPerDay: 16, utilizedHoursPerDay: 13.0, hourlyRate: 1400 },
    { code: 'WC-ASY01', name: 'Centrifugal Pump Assembly Line', plantCode: '1000', capacityHoursPerDay: 22, utilizedHoursPerDay: 18.0, hourlyRate: 1600 },
    { code: 'WC-HYD01', name: 'Hydraulic Power Pack Test & Assy', plantCode: '1000', capacityHoursPerDay: 16, utilizedHoursPerDay: 11.5, hourlyRate: 1750 },
    { code: 'WC-PNL01', name: 'VFD Automation Panel Wiring Bay', plantCode: '1000', capacityHoursPerDay: 16, utilizedHoursPerDay: 12.0, hourlyRate: 1500 },
    { code: 'WC-PNT01', name: 'Epoxy Coat & Curing Booth', plantCode: '1000', capacityHoursPerDay: 14, utilizedHoursPerDay: 9.5, hourlyRate: 1100 },
  ];

  const boms: BillOfMaterials[] = [
    {
      bomId: 'BOM-3001',
      finishedMaterialNumber: 'MAT-3001',
      finishedDescription: 'GIM Centrifugal Process Pump 15kW (CP-150)',
      plantCode: '1000',
      baseQuantity: 1,
      workCentreCode: 'WC-ASY01',
      routingSteps: ['10: Shaft & Impeller Balancing', '20: Casing Assembly & Seal Fit', '30: Motor Coupling & Hydro Test', '40: Epoxy Coat & Crate'],
      components: [
        { componentMaterialNumber: 'MAT-1004', componentDescription: 'Ductile Iron Pump Casing Raw Casting GG50', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-2001', componentDescription: 'Machined Pump Impeller Assembly 150mm', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-2003', componentDescription: 'Precision Ground Rotor Shaft 45mm', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-5001', componentDescription: 'SKF-Equiv Deep Groove Bearing 6312-2RS', quantityPerUnit: 2, unit: 'EA' },
        { componentMaterialNumber: 'MAT-1013', componentDescription: 'Ceramic Mechanical Seal Face SiC', quantityPerUnit: 1, unit: 'EA' },
      ],
    },
    {
      bomId: 'BOM-3003',
      finishedMaterialNumber: 'MAT-3003',
      finishedDescription: 'GIM Helical Inline Geared Motor 7.5kW',
      plantCode: '1000',
      baseQuantity: 1,
      workCentreCode: 'WC-WND01',
      routingSteps: ['10: Stator Winding & Varnish', '20: Gearbox Pinion Mesh', '30: Load & Thermal Run Test'],
      components: [
        { componentMaterialNumber: 'MAT-2002', componentDescription: 'Wound 3-Phase Stator Core 15kW', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-2005', componentDescription: 'Powder-Coated Motor Housing Frame 160M', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-2006', componentDescription: 'Helical Gearbox Input Pinion Set', quantityPerUnit: 1, unit: 'SET' },
        { componentMaterialNumber: 'MAT-1003', componentDescription: 'Electrolytic Copper Winding Wire 2.5mm', quantityPerUnit: 4, unit: 'KG' },
      ],
    },
    {
      bomId: 'BOM-3004',
      finishedMaterialNumber: 'MAT-3004',
      finishedDescription: 'GIM Hydraulic Power Pack Unit 100L',
      plantCode: '1000',
      baseQuantity: 1,
      workCentreCode: 'WC-HYD01',
      routingSteps: ['10: Tank Fabrication', '20: Manifold & Valve Mounting', '30: 250-Bar Pressure Qualification'],
      components: [
        { componentMaterialNumber: 'MAT-1010', componentDescription: 'Cold Rolled Mild Steel Sheet 3mm', quantityPerUnit: 35, unit: 'KG' },
        { componentMaterialNumber: 'MAT-2004', componentDescription: 'CNC Machined Valve Body Block', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-2008', componentDescription: 'Hydraulic Manifold Sub-Plate 4-Port', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-5004', componentDescription: 'Solenoid Directional Valve 24VDC 4WE6', quantityPerUnit: 2, unit: 'EA' },
      ],
    },
    {
      bomId: 'BOM-3005',
      finishedMaterialNumber: 'MAT-3005',
      finishedDescription: 'GIM Smart VFD Automation Panel 22kW',
      plantCode: '1000',
      baseQuantity: 1,
      workCentreCode: 'WC-PNL01',
      routingSteps: ['10: Enclosure Punching & Powder Coat', '20: PCB & Sensor Harnessing', '30: HIL Firmware & Burn-In'],
      components: [
        { componentMaterialNumber: 'MAT-1010', componentDescription: 'Cold Rolled Mild Steel Sheet 3mm', quantityPerUnit: 20, unit: 'KG' },
        { componentMaterialNumber: 'MAT-2007', componentDescription: 'Pre-Wired VFD Control PCB Module', quantityPerUnit: 1, unit: 'EA' },
        { componentMaterialNumber: 'MAT-5005', componentDescription: 'Industrial Proximity Sensor M18 PNP', quantityPerUnit: 2, unit: 'EA' },
      ],
    },
  ];

  const productionOrders: ProductionOrder[] = Array.from({ length: 12 }, (_, i) => {
    const bom = boms[i % boms.length];
    const qty = 6 + (i % 5) * 3;
    const status: ProductionOrder['status'] =
      i < 4 ? 'Completed' : i < 7 ? 'Confirmed' : i < 9 ? 'Components Issued' : i < 11 ? 'Released' : 'Planned';
    return {
      orderNumber: `PROD-${100001 + i}`,
      materialNumber: bom.finishedMaterialNumber,
      materialDescription: bom.finishedDescription,
      plantCode: '1000',
      storageLocation: 'FG01',
      workCentreCode: bom.workCentreCode,
      plannedQuantity: qty,
      confirmedQuantity: status === 'Completed' || status === 'Confirmed' ? qty : 0,
      startDate: addDays(today, -(15 - i)),
      endDate: addDays(today, -(10 - i)),
      status,
      componentsRequired: bom.components.map((c) => {
        const inv = inventory.find((r) => r.materialNumber === c.componentMaterialNumber);
        const req = c.quantityPerUnit * qty;
        return {
          materialNumber: c.componentMaterialNumber,
          description: c.componentDescription,
          requiredQty: req,
          availableQty: inv?.unrestrictedStock ?? 0,
          issuedQty: status === 'Completed' || status === 'Confirmed' || status === 'Components Issued' ? req : 0,
        };
      }),
    };
  });

  // 18-month historical demand series for key SKUs
  const demandHistory: DemandHistoryPoint[] = [];
  const demandMaterials = ['MAT-3001', 'MAT-3003', 'MAT-3004', 'MAT-3005', 'MAT-1002', 'MAT-1006'];
  demandMaterials.forEach((matCode, mIdx) => {
    const base = matCode === 'MAT-1002' ? 2200 : matCode === 'MAT-1006' ? 1800 : 85 - mIdx * 8;
    for (let m = 17; m >= 0; m--) {
      const dt = new Date('2026-11-01');
      dt.setMonth(dt.getMonth() - m);
      const period = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const seasonal = 1 + 0.18 * Math.sin(((dt.getMonth() + 1) / 12) * Math.PI * 2);
      const trend = 1 + (17 - m) * 0.014;
      const noise = ((m * 17 + mIdx * 7) % 11 - 5) * 0.015;
      const actual = Math.round(base * seasonal * trend * (1 + noise));
      const forecast = Math.round(base * seasonal * trend);
      demandHistory.push({ period, materialNumber: matCode, actualDemand: actual, forecastedDemand: forecast });
    }
  });

  // Quality Management
  const inspectionLots: InspectionLot[] = [
    { lotNumber: 'QM-020001', inspectionType: 'Incoming', referenceDoc: 'GR-500003', materialNumber: 'MAT-1003', materialDescription: 'Electrolytic Copper Winding Wire 2.5mm', vendorCode: 'VND-1006', plantCode: '1000', batchNumber: 'B26103', lotQuantity: 60, inspectedQuantity: 0, defectiveQuantity: 0, defectNotes: 'Awaiting tensile & conductivity test', qualityScore: 0, decision: 'Pending', inspectionDate: today, inspector: 'Priya Menon' },
    { lotNumber: 'QM-020002', inspectionType: 'In-Process', referenceDoc: 'PROD-100005', materialNumber: 'MAT-2007', materialDescription: 'Pre-Wired VFD Control PCB Module', vendorCode: 'VND-1011', plantCode: '1000', batchNumber: 'B26121', lotQuantity: 8, inspectedQuantity: 0, defectiveQuantity: 0, defectNotes: 'Thermal burn-in verification in queue', qualityScore: 0, decision: 'Pending', inspectionDate: today, inspector: 'Priya Menon' },
    { lotNumber: 'QM-020003', inspectionType: 'Incoming', referenceDoc: 'GR-500006', materialNumber: 'MAT-1013', materialDescription: 'Ceramic Mechanical Seal Face SiC', vendorCode: 'VND-1004', plantCode: '1000', batchNumber: 'B26113', lotQuantity: 45, inspectedQuantity: 45, defectiveQuantity: 14, defectNotes: 'Micro-chipping on seal face edge exceeding tolerance', qualityScore: 69, decision: 'Rejected (Blocked)', inspectionDate: addDays(today, -3), inspector: 'Priya Menon' },
    { lotNumber: 'QM-020004', inspectionType: 'Final', referenceDoc: 'PROD-100001', materialNumber: 'MAT-3001', materialDescription: 'GIM Centrifugal Process Pump 15kW (CP-150)', plantCode: '1000', batchNumber: 'B26123', lotQuantity: 12, inspectedQuantity: 12, defectiveQuantity: 0, defectNotes: 'Hydrostatic 16-bar & vibration passed ISO 10816', qualityScore: 99, decision: 'Accepted (Unrestricted)', inspectionDate: addDays(today, -5), inspector: 'Suresh Iyer' },
    { lotNumber: 'QM-020005', inspectionType: 'Incoming', referenceDoc: 'GR-500002', materialNumber: 'MAT-1002', materialDescription: 'EN24 Alloy Steel Forged Shaft Bar 80mm', vendorCode: 'VND-1001', plantCode: '1000', batchNumber: 'B26102', lotQuantity: 400, inspectedQuantity: 400, defectiveQuantity: 4, defectNotes: 'Minor ultrasonic surface inclusion on 1 bar', qualityScore: 98, decision: 'Accepted (Unrestricted)', inspectionDate: addDays(today, -7), inspector: 'Priya Menon' },
  ];

  const qualityNotifications: QualityNotification[] = [
    { notificationId: 'QN-40001', lotNumber: 'QM-020003', materialNumber: 'MAT-1013', vendorCode: 'VND-1004', severity: 'Critical', issueSummary: '14 units rejected for edge chipping; moved to Blocked Stock', status: 'Root Cause Analysis', createdDate: addDays(today, -3) },
    { notificationId: 'QN-40002', lotNumber: 'QM-020001', materialNumber: 'MAT-1003', vendorCode: 'VND-1006', severity: 'Major', issueSummary: 'Delayed vendor CoA certificate on batch B26103', status: 'Open', createdDate: addDays(today, -1) },
  ];

  // Returns Management (RMAs)
  const returnOrders: ReturnOrder[] = [
    { rmaNumber: 'RMA-650001', returnType: 'Customer Return', referenceDoc: 'DEL-800004', partyId: 'CUST-2004', partyName: 'Thermax Energy Solutions', materialNumber: 'MAT-3004', materialDescription: 'GIM Hydraulic Power Pack Unit 100L', quantity: 1, reason: 'Pressure relief valve weeping at 180 bar', returnDeliveryNumber: 'RDEL-89001', qiDisposition: 'Repairable Stock', resolution: 'Replacement Issued', resolutionValue: 62000, createdDate: addDays(today, -6), status: 'Resolved' },
    { rmaNumber: 'RMA-650002', returnType: 'Vendor Return', referenceDoc: 'GR-500006', partyId: 'VND-1004', partyName: 'Kalyani Bearings & Seals Ltd.', materialNumber: 'MAT-1013', materialDescription: 'Ceramic Mechanical Seal Face SiC', quantity: 10, reason: 'Failed Incoming Quality Inspection Lot QM-020003', returnDeliveryNumber: 'RDEL-89002', qiDisposition: 'Scrap Stock', resolution: 'Vendor Credit Note', resolutionValue: 11200, createdDate: addDays(today, -2), status: 'Inspected' },
    { rmaNumber: 'RMA-650003', returnType: 'Customer Return', referenceDoc: 'DEL-800007', partyId: 'CUST-2007', partyName: 'Southern Industrial Distributors', materialNumber: 'MAT-3003', materialDescription: 'GIM Helical Inline Geared Motor 7.5kW', quantity: 2, reason: 'Wrong gear ratio ordered by customer', returnDeliveryNumber: 'RDEL-89003', qiDisposition: 'Pending Inspection', resolution: 'Pending', resolutionValue: 72800, createdDate: today, status: 'Received' },
  ];

  // GL Postings (FI-MM & FI-SD)
  const glPostings: GLPosting[] = [
    ...goodsReceipts.slice(0, 6).map((gr, i) => ({
      journalId: `FI-19000${i + 1}`,
      postingDate: gr.postingDate,
      referenceDoc: gr.materialDocNumber,
      documentType: 'WE (Goods Receipt)' as const,
      debitAccount: '140000 · Inventory Asset',
      creditAccount: '191100 · GR/IR Clearing Account',
      amount: gr.acceptedQuantity * (materials.find((m) => m.materialNumber === gr.materialNumber)?.standardPrice ?? 1000),
      plantCode: gr.plantCode,
      description: `GR 101 for ${gr.poNumber} (${gr.materialNumber})`,
    })),
    ...vendorInvoices.slice(0, 4).map((inv, i) => ({
      journalId: `FI-51000${i + 1}`,
      postingDate: inv.postingDate,
      referenceDoc: inv.invoiceNumber,
      documentType: 'RE (Vendor Invoice)' as const,
      debitAccount: '191100 · GR/IR Clearing Account',
      creditAccount: `210000 · AP Trade (${inv.vendorCode})`,
      amount: inv.totalInvoiceAmount,
      plantCode: '1000',
      description: `MIRO Invoice Verification ${inv.vendorInvoiceRef}`,
    })),
    ...billingDocuments.slice(0, 4).map((bill, i) => ({
      journalId: `FI-90000${i + 1}`,
      postingDate: bill.billingDate,
      referenceDoc: bill.billingNumber,
      documentType: 'RV (Customer Billing)' as const,
      debitAccount: `120000 · AR Customer (${bill.customerId})`,
      creditAccount: '400000 · Industrial Sales Revenue & GST',
      amount: bill.totalInvoiceAmount,
      plantCode: '2000',
      description: `VF01 Billing against ${bill.salesOrderNumber}`,
    })),
  ];

  // Approvals Inbox
  const approvals: ApprovalWorkflowItem[] = [
    ...purchaseRequisitions
      .filter((pr) => pr.approvalStatus === 'Pending Approval' || pr.approvalStatus === 'Submitted')
      .slice(0, 5)
      .map((pr, idx) => ({
        id: `WF-PR-${idx + 1}`,
        documentType: 'Purchase Requisition' as const,
        documentNumber: pr.prNumber,
        requester: pr.requester,
        approverRole: 'PROC_MGR' as const,
        submissionDate: pr.documentDate,
        amount: pr.quantity * pr.estimatedPrice,
        status: pr.approvalStatus,
        comments: 'Awaiting Procurement Manager approval',
        history: [{ timestamp: pr.documentDate, actor: pr.requester, action: 'Submitted', comment: 'Created via ME51N' }],
      })),
    ...purchaseOrders
      .filter((po) => po.approvalStatus === 'Pending Approval')
      .map((po, idx) => ({
        id: `WF-PO-${idx + 1}`,
        documentType: 'Purchase Order' as const,
        documentNumber: po.poNumber,
        requester: 'Siddharth Verma (Purchase Exec)',
        approverRole: 'PROC_MGR' as const,
        submissionDate: po.documentDate,
        amount: po.totalPoValue,
        status: po.approvalStatus,
        comments: 'Exceeds standard executive release threshold',
        history: [{ timestamp: po.documentDate, actor: 'Siddharth Verma', action: 'Submitted', comment: 'Created via ME21N' }],
      })),
    ...vendorInvoices
      .filter((inv) => inv.approvalStatus === 'Pending Approval')
      .map((inv, idx) => ({
        id: `WF-INV-${idx + 1}`,
        documentType: 'Vendor Invoice' as const,
        documentNumber: inv.invoiceNumber,
        requester: 'Nandini Rao (Finance Exec)',
        approverRole: 'FIN_EXEC' as const,
        submissionDate: inv.postingDate,
        amount: inv.totalInvoiceAmount,
        status: inv.approvalStatus,
        comments: `MIRO 3-way match variance: ${inv.matchStatus}`,
        history: [{ timestamp: inv.postingDate, actor: 'Nandini Rao', action: 'Flagged', comment: inv.matchStatus }],
      })),
  ];

  // Notifications
  const notifications: NotificationItem[] = [
    { id: 'NTF-01', category: 'Stockout Risk', severity: 'High', title: 'Stockout Alert: MAT-1006', message: 'CRGO Silicon Steel Stator Lamination Sheet has 0 unrestricted stock at Plant 1000.', referenceDoc: 'MAT-1006', targetModule: 'inventory', createdAt: today, read: false },
    { id: 'NTF-02', category: 'Stockout Risk', severity: 'High', title: 'Stockout Alert: MAT-5004', message: 'Solenoid Directional Valve 24VDC 4WE6 is out of stock (0 EA) impacting BOM-3004.', referenceDoc: 'MAT-5004', targetModule: 'inventory', createdAt: today, read: false },
    { id: 'NTF-03', category: 'Low Inventory', severity: 'High', title: 'Below Safety Stock: MAT-1003', message: 'Electrolytic Copper Winding Wire (180 KG) is below Safety Stock (200 KG).', referenceDoc: 'MAT-1003', targetModule: 'supply-planning', createdAt: today, read: false },
    { id: 'NTF-04', category: 'Delayed Shipment', severity: 'High', title: 'Shipment Delayed: SHP-700009 & SHP-700011', message: 'Two active outbound shipments flagged with transit delays exceeding +8h.', referenceDoc: 'SHP-700009', targetModule: 'transportation', createdAt: today, read: false },
    { id: 'NTF-05', category: 'Invoice Mismatch', severity: 'Medium', title: 'MIRO 3-Way Match Variance', message: 'INV-5100005 (Qty +5) and INV-5100008 (Price +8%) require Finance review.', referenceDoc: 'INV-5100005', targetModule: 'procurement', createdAt: addDays(today, -1), read: false },
    { id: 'NTF-06', category: 'Expiring Batch', severity: 'Medium', title: 'Batch B26107 Expiring in 18 Days', message: 'Viton Fluoroelastomer O-Ring Compound Sheet at Plant 1000 requires FEFO consumption.', referenceDoc: 'MAT-1007', targetModule: 'warehouse', createdAt: addDays(today, -1), read: false },
    { id: 'NTF-07', category: 'Overstock', severity: 'Low', title: 'Overstock Detected: MAT-1009 & MAT-3010', message: 'Brass Impeller Ingot (1,650 KG) and Slurry Pump (68 EA) exceed Maximum Stock limits.', referenceDoc: 'MAT-3010', targetModule: 'inventory', createdAt: addDays(today, -2), read: true },
    { id: 'NTF-08', category: 'Pending PO', severity: 'Medium', title: '4 Purchase Orders Pending Release', message: 'PO-4500019 through PO-4500022 require Procurement Manager approval.', referenceDoc: 'PO-4500019', targetModule: 'procurement', createdAt: today, read: false },
    { id: 'NTF-09', category: 'Quality Rejection', severity: 'High', title: 'QM Lot Rejected: QM-020003', message: '14 units of Ceramic Mechanical Seal Face moved to Blocked Stock.', referenceDoc: 'QM-020003', targetModule: 'quality', createdAt: addDays(today, -3), read: false },
    { id: 'NTF-10', category: 'Pending WM Task', severity: 'Low', title: '3 Open Warehouse Tasks in WH1/WH2', message: 'Putaway WT-300001 and Picking WT-300002 awaiting operator confirmation.', referenceDoc: 'WT-300001', targetModule: 'warehouse', createdAt: today, read: false },
  ];

  // 12 Simulated Users (one per Role)
  const users: UserAccount[] = [
    { id: 'USR-01', username: 'A.SHARMA', fullName: 'Aditya Sharma', email: 'aditya.sharma@gim-erp.in', roleId: 'SYS_ADMIN', plantId: '1000', department: 'IT & ERP Governance', active: true, lastLogin: today },
    { id: 'USR-02', username: 'M.DESAI', fullName: 'Meera Desai', email: 'meera.desai@gim-erp.in', roleId: 'PROC_MGR', plantId: '1000', department: 'Strategic Sourcing', active: true, lastLogin: today },
    { id: 'USR-03', username: 'S.VERMA', fullName: 'Siddharth Verma', email: 'siddharth.verma@gim-erp.in', roleId: 'PURCH_EXEC', plantId: '1000', department: 'Direct Procurement', active: true, lastLogin: today },
    { id: 'USR-04', username: 'A.MEHTA', fullName: 'Arjun Mehta', email: 'arjun.mehta@gim-erp.in', roleId: 'INV_MGR', plantId: '1000', department: 'Inventory Control', active: true, lastLogin: today },
    { id: 'USR-05', username: 'K.NAIR', fullName: 'Karthik Nair', email: 'karthik.nair@gim-erp.in', roleId: 'WH_MGR', plantId: '2000', department: 'EWM Operations', active: true, lastLogin: today },
    { id: 'USR-06', username: 'R.KULKARNI', fullName: 'Rohan Kulkarni', email: 'rohan.kulkarni@gim-erp.in', roleId: 'LOG_MGR', plantId: '2000', department: 'Logistics Execution', active: true, lastLogin: today },
    { id: 'USR-07', username: 'D.PATEL', fullName: 'Devendra Patel', email: 'devendra.patel@gim-erp.in', roleId: 'TRANS_MGR', plantId: '2000', department: 'Transportation & Fleet', active: true, lastLogin: today },
    { id: 'USR-08', username: 'N.KAPOOR', fullName: 'Neha Kapoor', email: 'neha.kapoor@gim-erp.in', roleId: 'SALES_MGR', plantId: '2000', department: 'Sales & Distribution', active: true, lastLogin: today },
    { id: 'USR-09', username: 'V.SINGH', fullName: 'Vikram Singh', email: 'vikram.singh@gim-erp.in', roleId: 'PROD_PLAN', plantId: '1000', department: 'Production & MRP', active: true, lastLogin: today },
    { id: 'USR-10', username: 'N.RAO', fullName: 'Nandini Rao', email: 'nandini.rao@gim-erp.in', roleId: 'FIN_EXEC', plantId: '1000', department: 'Finance & Controlling', active: true, lastLogin: today },
    { id: 'USR-11', username: 'P.MENON', fullName: 'Priya Menon', email: 'priya.menon@gim-erp.in', roleId: 'QUAL_MGR', plantId: '1000', department: 'Quality Assurance', active: true, lastLogin: today },
    { id: 'USR-12', username: 'A.GUPTA', fullName: 'Ananya Gupta', email: 'ananya.gupta@gim-erp.in', roleId: 'SC_ANALYST', plantId: '1000', department: 'Supply Chain Analytics', active: true, lastLogin: today },
  ];

  const auditLogs: AuditLogEntry[] = [
    { id: 'AUD-001', timestamp: `${today}T08:15:00Z`, user: 'Aditya Sharma', role: 'System Administrator', tcode: 'ADMIN', action: 'Initialize Company Code', documentNumber: 'GIM001', details: 'Loaded Global Industrial Manufacturing Ltd. master data and plant configuration' },
    { id: 'AUD-002', timestamp: `${today}T09:02:00Z`, user: 'Arjun Mehta', role: 'Inventory Manager', tcode: 'MIGO', action: 'Post Goods Receipt 101', documentNumber: 'MATDOC-5000014', details: 'Posted GR against PO-4500014 into Plant 1000 / RM01' },
    { id: 'AUD-003', timestamp: `${today}T09:30:00Z`, user: 'Priya Menon', role: 'Quality Manager', tcode: 'QM', action: 'Reject Inspection Lot', documentNumber: 'QM-020003', details: 'Rejected 14 EA MAT-1013 and transferred to Blocked Stock' },
    { id: 'AUD-004', timestamp: `${today}T10:12:00Z`, user: 'Nandini Rao', role: 'Finance Executive', tcode: 'MIRO', action: 'Flag Invoice Discrepancy', documentNumber: 'INV-5100008', details: 'Detected +8% unit price variance against PO-4500008' },
  ];

  return {
    orgEntities,
    materials,
    vendors,
    customers,
    purchaseRequisitions,
    rfqs,
    vendorQuotations,
    purchaseOrders,
    goodsReceipts,
    vendorInvoices,
    inventory,
    materialDocuments,
    storageBins,
    warehouseTasks,
    vehicles,
    shipments,
    salesOrders,
    outboundDeliveries,
    billingDocuments,
    workCentres,
    boms,
    productionOrders,
    demandHistory,
    inspectionLots,
    qualityNotifications,
    returnOrders,
    glPostings,
    approvals,
    notifications,
    auditLogs,
    aiRecommendations: [],
    users,
    activeUserId: 'USR-01',
    transporeonTransports: [],
    transporeonAllocations: [],
    transporeonSyncHistory: [],
    transporeonApiLogs: [],
    transporeonTestResults: [],
  };
}
