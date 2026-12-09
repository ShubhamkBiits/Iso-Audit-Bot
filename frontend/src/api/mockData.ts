// export const audits=[{id:'AUD-2026-014',name:'Information Security Management System',standard:'ISO/IEC 27001',edition:'2022',score:78,previous:71,status:'completed',date:'2026-12-04'},{id:'AUD-2026-013',name:'Quality Management System',standard:'ISO 9001',edition:'2015',score:86,previous:82,status:'completed',date:'2026-11-18'}];
// export const findings=[
// {id:'F-001',clause:'A.5.1',standard:'ISO/IEC 27001:2022',title:'Information security policies',severity:'major',assessment:'partial',confidence:.91,review:'pending',requirement:'A set of information security policies shall be defined, approved by management, published and communicated.',observed:'The uploaded policy is available but the latest management approval record was not found.',fix:'Obtain management approval, record the approval date and communicate the current policy to relevant personnel.',evidence:[{doc:'Information_Security_Policy_v3.pdf',page:2,quote:'This policy is reviewed periodically by the Information Security Manager.',verified:true}]},
// {id:'F-002',clause:'A.5.9',standard:'ISO/IEC 27001:2022',title:'Inventory of information and other associated assets',severity:'minor',assessment:'partial',confidence:.83,review:'pending',requirement:'An inventory of information and other associated assets shall be developed and maintained.',observed:'An asset register exists but ownership is missing for several entries.',fix:'Assign an accountable owner to every in-scope asset and establish a periodic review.',evidence:[{doc:'Asset_Register.xlsx',page:1,quote:'Asset ID, Description, Classification, Location',verified:true}]},
// {id:'F-003',clause:'A.5.15',standard:'ISO/IEC 27001:2022',title:'Access control',severity:'observation',assessment:'met',confidence:.96,review:'accepted',requirement:'Rules to control physical and logical access shall be established and implemented.',observed:'Access control policy defines role-based access and periodic review.',fix:'Continue quarterly access reviews and retain evidence.',evidence:[{doc:'Access_Control_Policy.pdf',page:4,quote:'Access rights are reviewed every quarter.',verified:true}]},
// {id:'F-004',clause:'A.6.3',standard:'ISO/IEC 27001:2022',title:'Information security awareness',severity:'major',assessment:'missing',confidence:.58,review:'pending',requirement:'Personnel and relevant interested parties shall receive appropriate information security awareness and training.',observed:'No training completion records were identified in the supplied documents.',fix:'Maintain a training plan, attendance records and effectiveness checks.',evidence:[]}
// ];
// export const documents=[{id:'DOC-001',name:'Information_Security_Policy_v3.pdf',type:'PDF',size:'2.4 MB',version:'v3',uploaded:'2026-12-02',status:'Indexed'},{id:'DOC-002',name:'Asset_Register.xlsx',type:'XLSX',size:'840 KB',version:'v2',uploaded:'2026-12-01',status:'Indexed'},{id:'DOC-003',name:'Access_Control_Policy.pdf',type:'PDF',size:'1.2 MB',version:'v1',uploaded:'2026-11-29',status:'Indexed'}];
// export const standards=[{code:'ISO/IEC 27001',name:'Information security management',editions:[{id:'27001-2022',label:'2022',status:'current',kb:'ready'},{id:'27001-2026',label:'2026',status:'draft',kb:'not_imported'}]},{code:'ISO 9001',name:'Quality management',editions:[{id:'9001-2015',label:'2015',status:'current',kb:'ready'}]},{code:'ISO 14001',name:'Environmental management',editions:[{id:'14001-2015',label:'2015',status:'current',kb:'ready'}]},{code:'ISO 45001',name:'Occupational health and safety',editions:[{id:'45001-2018',label:'2018',status:'current',kb:'ready'}]}];


export interface AuditRecord {
    id: string;
    name: string;
    standard: string;
    edition: string;
    score: number;
    previous: number;
    status: string;
    date: string;
}

export interface EvidenceItem {
    doc: string;
    page: number;
    quote: string;
    verified: boolean;
}

export interface FindingRecord {
    id: string;
    clause: string;
    standard: string;
    title: string;
    severity: 'major' | 'minor' | 'observation' | string;
    assessment: 'partial' | 'met' | 'missing' | string;
    confidence: number;
    review: 'pending' | 'accepted' | string;
    requirement: string;
    observed: string;
    fix: string;
    evidence: EvidenceItem[];
}

export interface DocumentRecord {
    id: string;
    name: string;
    type: string;
    size: string;
    version: string;
    uploaded: string;
    status: string;
}

export interface StandardEdition {
    id: string;
    label: string;
    status: string;
    kb: string;
}

export interface StandardRecord {
    code: string;
    name: string;
    editions: StandardEdition[];
}

export const audits: AuditRecord[] = [];
export const findings: FindingRecord[] = [];
export const documents: DocumentRecord[] = [];
export const standards: StandardRecord[] = [];

import axios from 'axios';
import { AuthProvider } from '../auth/AuthProvider';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        if (status === 403) {
            error.message =
                error.response?.data?.detail ||
                'Your account does not have permission to perform this action.';
        } else if (status === 404) {
            error.message = 'The requested item was not found.';
        } else if (status === 409 || status === 422) {
            error.message =
                error.response?.data?.detail ||
                'The request could not be completed. Review the details and try again.';
        }
        return Promise.reject(error);
    }
);

export const mockMode = import.meta.env.VITE_USE_MOCKS === 'true';

