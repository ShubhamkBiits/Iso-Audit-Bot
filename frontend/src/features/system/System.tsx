import { Activity, Database, HardDrive, Server, Workflow } from 'lucide-react';
import { Card, PageTitle, Stat, SectionHeading, Badge } from '../../components/ui';

export interface ServiceStatusItem {
  name: string;
  status: string;
  tone?: 'success' | 'warning' | 'danger' | 'info';
}

export interface SystemEventItem {
  id: string;
  title: string;
  meta: string;
  tone?: 'success' | 'warning' | 'danger' | 'info';
  badgeLabel?: string;
}

export default function System() {
  const services: ServiceStatusItem[] = [];
  const events: SystemEventItem[] = [];

  return (
    <>
      <PageTitle
        title="System health"
        subtitle="Internal service availability, processing pipeline and recent events."
      />
      <div className="stats-grid">
        <Stat label="API service" value="—" change="Not synced with backend" icon={<Server />} />
        <Stat label="Database" value="—" change="Not synced with backend" icon={<Database />} />
        <Stat label="Queue depth" value={0} change="No active queue data" icon={<Workflow />} />
        <Stat label="Storage" value="—" change="No capacity data" icon={<HardDrive />} />
      </div>
      <Card>
        <SectionHeading title="Service status" detail="Local deployment components." />
        {services.length > 0 ? (
          <div className="service-list">
            {services.map((service) => (
              <div className="service-row" key={service.name}>
                <span>
                  <Activity size={16} />
                  {service.name}
                </span>
                <Badge tone={service.tone ?? 'info'}>{service.status}</Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state">No service status data available.</p>
        )}
      </Card>
      <Card>
        <SectionHeading title="Recent system events" />
        {events.length > 0 ? (
          events.map((event) => (
            <div className="event-row" key={event.id}>
              <span className="event-dot" />
              <div>
                <b>{event.title}</b>
                <small>{event.meta}</small>
              </div>
              <Badge tone={event.tone ?? 'info'}>{event.badgeLabel ?? 'Info'}</Badge>
            </div>
          ))
        ) : (
          <p className="empty-state">No recent system events.</p>
        )}
      </Card>
    </>
  );
}