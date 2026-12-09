import { useState } from 'react';
import { CalendarDays, UserRound } from 'lucide-react';
import { Card, PageTitle, Badge, SectionHeading } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';
type Item = {
    id: string;
    title: string;
    clause: string;
    owner: string;
    due: string;
    status: string;
    accepted: boolean;
    hasEvidence: boolean
};
const initial: Item[] = [
    { id: 'ACT-01', title: 'Record management approval of information security policy', clause: 'A.5.1', owner: 'Alex Morgan', due: '2026-12-15', status: 'open', accepted: true, hasEvidence: false },
    { id: 'ACT-02', title: 'Assign owners to all in-scope information assets', clause: 'A.5.9', owner: 'Jordan Lee', due: '2026-12-19', status: 'in_progress', accepted: true, hasEvidence: false },
    { id: 'ACT-03', title: 'Publish annual security awareness completion report', clause: 'A.6.3', owner: 'Taylor Reed', due: '2026-12-22', status: 'review', accepted: true, hasEvidence: true },
    { id: 'ACT-04', title: 'Close access review actions', clause: 'A.5.15', owner: 'Alex Morgan', due: '2026-12-08', status: 'closed', accepted: true, hasEvidence: true }];
const cols = [['open', 'Open'], ['in_progress', 'In progress'], ['review', 'Review'], ['closed', 'Closed']];
export default function Remediation() {
    const { can } = useAuth();
    const [items, setItems] = useState(initial);
    const move = (id: string, status: string) => {
        const item = items.find(x => x.id === id);
        if (status === 'closed' && (!item?.accepted || !item?.hasEvidence)) {
            alert('This action cannot be closed until its finding is accepted and evidence of the fix is attached.');
            return
        } setItems(p => p.map(x => x.id === id ? { ...x, status } : x))
    };
    return <>
        <PageTitle title="Remediation tracker" subtitle="Track corrective actions, accountable owners and due dates." />
        <div className="board">{cols.map(([key, label]) => <div className="board-column" key={key}>
            <div className="board-column-head">
                <b>{label}</b><Badge>{items.filter(x => x.status === key).length}</Badge>
            </div>{items.filter(x => x.status === key).map(item => <Card className="task-card" key={item.id}>
                <div className="task-id">{item.id} · {item.clause}</div>
                <b>{item.title}</b>
                <div className="task-meta">
                    <span><UserRound size={13} />{item.owner}</span>
                    <span><CalendarDays size={13} />{item.due}</span>
                </div>
                {can('findings:review') && <select aria-label={`Move ${item.id}`} value={item.status} onChange={e => move(item.id, e.target.value)}>{cols.map(([v, l]) => <option key={v} value={v}>{l}

                </option>
                )}
                </select>
                }
            </Card>
            )}
        </div>
        )}
        </div>
        <p className="muted board-note">Closing an action requires an accepted finding and evidence of the fix. The API remains the final authority.</p>
    </>
}
