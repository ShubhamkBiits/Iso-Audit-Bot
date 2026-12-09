import type { ReactNode } from 'react';
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <section className={`card ${className}`}>{children}</section>
}
export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
    return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div>{action}</div>}</div>
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
    return <span className={`badge ${tone}`}>{children}</span>
}
export function Stat({ label, value, change, icon }: { label: string; value: string | number; change?: string; icon?: ReactNode }) {
    return <Card><div className="stat-head"><span>{label}</span>{icon && <span className="stat-icon">{icon}</span>}</div><div className="stat-value">{value}</div>{change && <div className="stat-change">{change}</div>}</Card>
}
export function Empty({ title, detail }: { title: string; detail: string }) {
    return <div className="empty"><strong>{title}</strong><span>{detail}</span></div>
}
export function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
    return <div className="section-heading"><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{action}</div>
}
