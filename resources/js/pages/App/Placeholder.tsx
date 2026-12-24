import { useEffect,useState } from 'react';
import { Bell, RadioTower, Settings, Activity } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { api } from '../../lib/api';
type Props={auth:{user:{name:string;email:string}};organization:{name:string}|null;isDemo:boolean;kind:'events'|'alerts'|'settings'};
type Event={id:number;event_name:string;severity:string;source:string;message:string;occurred_at:string;is_simulated:boolean};
export default function Placeholder({auth,organization,isDemo,kind}:Props){
 const [events,setEvents]=useState<Event[]>([]);const [available,setAvailable]=useState(false);
 useEffect(()=>{if(kind==='events')void api<{available:boolean;data:Event[]}>('/api/demo/events').then(r=>{setAvailable(r.available);setEvents(r.data)}).catch(()=>setAvailable(false));},[kind]);
 const config={events:{title:'الأحداث',description:'سجل الأحداث المسجلة ضمن بيئة العرض التجريبية.',icon:RadioTower},alerts:{title:'التنبيهات',description:'إدارة القواعد متاحة عبر API، أما تقييم القواعد وإرسال الإشعارات الفعلية فما زالا قيد التنفيذ.',icon:Bell},settings:{title:'الإعدادات',description:'إعدادات الحساب ومساحة العمل ستتوفر هنا ضمن المراحل التالية.',icon:Settings}}[kind];const Icon=config.icon;
 return <AppLayout title={config.title} user={auth.user} organization={organization} isDemo={isDemo}><div className="page-heading"><div><p className="eyebrow">مساحة العمل</p><h1>{config.title}</h1><p>{config.description}</p></div></div>
 {kind==='events'?<>{available?<><div className="demo-ribbon"><span><Activity size={15}/> وضع العرض التجريبي</span><small>جميع السجلات التالية محاكاة وموسومة بوضوح.</small></div><div className="demo-data-panel"><div className="event-list">{events.map(event=><article className="event-row" key={event.id}><span className={`severity-dot ${event.severity}`}/><div className="event-main"><b>{event.event_name}</b><small>{event.message}</small></div><span className="event-source">{event.source}</span><time>{new Date(event.occurred_at).toLocaleString('ar')}</time><span className="simulated-label">محاكاة</span></article>)}</div></div></>:<div className="empty-panel"><Icon size={34}/><h2>لا توجد بيئة عرض بعد</h2><p>ارجع إلى النظرة العامة لتجهيز بيانات العرض التجريبية.</p></div>}</>:<div className="empty-panel"><Icon size={34}/><h2>{config.title} — مرحلة الربط</h2><p>{config.description}</p></div>}
 </AppLayout>
}
