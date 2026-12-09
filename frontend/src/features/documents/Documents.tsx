import { useState } from 'react';
import { Download, FileText, History, Trash2, Search } from 'lucide-react';
import { documents } from '../../api/mockData';
import { Card, PageTitle, Badge, SectionHeading } from '../../components/ui';
import { useAuth } from '../../auth/AuthProvider';
export default function Documents() {
    const { can } = useAuth();
    const [q, setQ] = useState('');
    const [rows, setRows] = useState(documents);
    const [selected, setSelected] = useState<string | null>(null);
    return <>
        <PageTitle title="Documents" subtitle="Browse evidence documents, inspect versions and manage the organisation repository." />
        <Card>
            <SectionHeading title="Document repository" detail={`${rows.length} documents in this workspace.`} />
            <div className="toolbar">
                <div className="search">
                    <Search size={16} />
                    <input placeholder="Search documents" value={q} onChange={e => setQ(e.target.value)} />
                </div>
                <Badge tone="success">Indexed repository</Badge>
            </div>
            <div className="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Document</th>
                            <th>Version</th>
                            <th>Size</th>
                            <th>Uploaded</th>
                            <th>Processing</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>{rows.filter(d => d.name.toLowerCase().includes(q.toLowerCase())).map(d => <tr key={d.id}>
                        <td>
                            <div className="doc-cell"><FileText size={19} />
                                <div><b>{d.name}</b><small>{d.id}</small>
                                </div>
                            </div>
                        </td>
                        <td>{d.version}</td>
                        <td>{d.size}</td>
                        <td>{d.uploaded}</td>
                        <td><Badge tone="success">{d.status}</Badge>
                        </td>
                        <td>
                            <div className="actions">
                                <button className="icon-button" title="Versions" onClick={() => setSelected(selected === d.id ? null : d.id)}><History size={16} />
                                </button>
                                <button className="icon-button" title="Download"><Download size={16} />
                                </button>
                                {can('documents:write') && <button className="icon-button danger-icon" title="Delete" onClick={() => setRows(p => p.filter(x => x.id !== d.id))}><Trash2 size={16} />
                                </button>
                                }
                            </div>
                        </td>
                    </tr>
                    )}
                    </tbody>
                </table>
            </div>
            {selected && <div className="version-panel"><b>Version history · {rows.find(x => x.id === selected)?.name}</b>
                <p>v3 · Current version · Uploaded 02 Dec 2026</p>
                <p>v2 · Previous version · Superseded</p>
                <p>v1 · Initial version · Superseded</p>
            </div>
            }
        </Card>
    </>
}
