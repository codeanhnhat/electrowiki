const labels: Record<string, string> = {
  draft: 'Bản nháp', pending: 'Chờ duyệt', published: 'Đã xuất bản', rejected: 'Yêu cầu chỉnh sửa',
};
export default function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{labels[status] || status}</span>;
}
