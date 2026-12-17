import { useNavigate } from "react-router-dom";
import { CheckCheck } from "lucide-react";
import { act, useMe } from "../../store/ws";
import { NoticeList, useMyNotices } from "../notices";
import { Button, Card, PageHead } from "../../ui/kit";
import { ROLE_LABEL } from "../../domain/roles";

export default function Notifications() {
  const me = useMe()!;
  const nav = useNavigate();
  const viewer = { role: me.role, reader: me.id };
  const { list, unread } = useMyNotices(viewer);
  return (
    <div>
      <PageHead eyebrow="Lainnya" title="Notifikasi" desc={`Kabar yang relevan untuk ${ROLE_LABEL[me.role].toLowerCase()}: pesanan, dapur, stok, dan uang. Kabar untuk peran lain tidak ditampilkan di sini.`}
        actions={unread > 0 && <Button variant="secondary" icon={<CheckCheck size={17} />} onClick={() => act({ type: "notice/read", ids: list.filter((n) => !n.readBy.includes(me.id)).map((n) => n.id), reader: me.id } as any, { silent: true })}>Tandai semua dibaca</Button>} />
      <Card className="max-w-3xl">
        <NoticeList list={list} reader={me.id} onPick={(n) => { act({ type: "notice/read", ids: [n.id], reader: me.id } as any, { silent: true }); if (n.link) nav(n.link); }} />
      </Card>
    </div>
  );
}
