import { useState } from 'react';
import { Check, GitCompareArrows, X } from 'lucide-react';
import { Card, PageTitle, Badge, SectionHeading } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';
export default function Edits() {
    const { can } = useAuth();
    const [status, setStatus] = useState('proposed');
    const [notice, setNotice] = useState('');
    return <>
        <PageTitle title="Proposed edits" subtitle="Compare AI-suggested document changes before creating a new version." />
        <Card>
            <SectionHeading title="Document change proposals" detail="AI edits never overwrite the original document." />
            <div className="proposal-head">
                <div>
                    <Badge tone="warning">Draft proposal</Badge>
                    <h2>Information Security Policy · Clause A.5.1</h2>
                    <p>Based on finding F-001 · Source version v3</p>
                </div>
                <Badge tone={status === 'accepted' ? 'success' : status === 'rejected' ? 'danger' : 'warning'}>{status}</Badge>
            </div>
            <div className="diff-grid">
                <div className="diff-pane removed">
                    <b>Original text</b>
                    <p>Information security policies are reviewed periodically by the Information Security Manager.</p>
                </div>
                <div className="diff-pane added">
                    <b>Proposed text</b>
                    <p>Information security policies shall be reviewed at planned intervals and when significant changes occur. Reviews and approvals shall be recorded by management, and the current approved policy shall be communicated to relevant personnel.</p>
                </div>
            </div>
            <div className="info-box">
                <GitCompareArrows size={17} /> Accepting this proposal creates a new document version. The original v3 remains available in version history.
            </div>
            {
                can('edits:accept') && status === 'proposed' && <div className="actions edit-actions">
                    <button className="btn secondary" onClick={() => { setStatus('rejected'); setNotice('Proposal rejected. The source document remains unchanged.') }}><X size={16} /> Reject proposal</button>
                    <button className="btn primary" onClick={() => { setStatus('accepted'); setNotice('Accepted in demo mode. A new document version would be created by the API.') }}>
                        <Check size={16} /> Accept and create new version</button>
                </div>
            }
            {notice && <p className="success-message">{notice}</p>
            }
        </Card>
    </>
}
