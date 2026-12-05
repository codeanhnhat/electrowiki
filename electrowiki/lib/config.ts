export const siteConfig = {
  name: 'Điện Thư Viện',
  shortName: 'ElectroWiki',
  description: 'Thư viện tri thức cộng đồng về điện tử, điện công nghiệp và tự động hóa.',
  // Chỉ bật khi đã bổ sung nội dung, chính sách và backend tương ứng.
  features: {
    marketing: false,
    supportCenter: false,
    partnerLinks: false,
  },
};

export const allowedAttachmentExtensions = new Set([
  'pdf', 'zip', '7z', 'stl', 'obj', 'mtl', 'step', 'stp', 'iges', 'igs',
  'glb', 'gltf', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'dxf', 'dwg', 'ino',
  'sch', 'brd', 'kicad_sch', 'kicad_pcb', 'txt', 'csv', 'json',
]);
export const maxAttachmentBytes = 20 * 1024 * 1024;
