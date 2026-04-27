// AIDA-based grouping for admin /content page. Each group has
// sections; each section lists explicit content keys. Non-listed
// keys fall into the 'misc' group at render time so nothing is lost.

export interface ContentSection {
  id: string;
  title: string;
  description?: string;
  keys: string[];
}

export interface ContentGroup {
  id: string;
  icon: string;
  title: string;
  tagline: string;
  sections: ContentSection[];
}

export const contentGroups: ContentGroup[] = [
  {
    id: 'attention',
    icon: 'fa-eye',
    title: 'A — Attention',
    tagline: 'Thu hút sự chú ý ngay đầu trang',
    sections: [
      {
        id: 'hero',
        title: 'Hero (đầu trang)',
        description: 'Banner đầu tiên khách thấy khi vào trang',
        keys: [
          'hero.eyebrow',
          'hero.headline',
          'hero.headline_accent',
          'hero.subhead',
          'hero.cta_primary',
          'hero.cta_secondary',
          'hero.badges',
        ],
      },
      {
        id: 'attention',
        title: 'Vòng lặp tà đạo',
        description: 'Section nói về vấn đề marketer mắc kẹt',
        keys: [
          'attention.eyebrow',
          'attention.eyebrow_icon',
          'attention.headline',
          'attention.headline_accent',
          'attention.subhead',
          'attention.cycle_steps',
          'attention.cycle_note',
          'attention.footer_line',
        ],
      },
    ],
  },
  {
    id: 'interest',
    icon: 'fa-lightbulb',
    title: 'I — Interest',
    tagline: 'Khơi gợi quan tâm bằng kiến trúc & insight',
    sections: [
      {
        id: 'mindset',
        title: 'Phá Băng Mindset',
        description: 'Giải mã hiểu lầm + 4 trụ cột tư duy AI',
        keys: [
          'mindset.eyebrow',
          'mindset.eyebrow_icon',
          'mindset.headline',
          'mindset.headline_accent',
          'mindset.subhead',
          'mindset.misconceptions_eyebrow',
          'mindset.misconceptions_title',
          'mindset.misconceptions',
          'mindset.truths_eyebrow',
          'mindset.truths_title',
          'mindset.truths',
          'mindset.pillars_eyebrow',
          'mindset.pillars_eyebrow_icon',
          'mindset.pillars_headline',
          'mindset.pillars_subhead',
          'mindset.pillars',
          'mindset.bottom_quote',
          'mindset.bottom_note',
        ],
      },
      {
        id: 'levels',
        title: '5 Cấp Độ AI',
        description: 'Định vị marketer từ Level 1 → Level 5',
        keys: [
          'levels.eyebrow',
          'levels.eyebrow_icon',
          'levels.headline',
          'levels.headline_accent',
          'levels.subhead',
          'levels.items',
          'levels.summary_start_label',
          'levels.summary_start_value',
          'levels.summary_start_note',
          'levels.summary_after_label',
          'levels.summary_after_value',
          'levels.summary_after_note',
          'levels.summary_future_label',
          'levels.summary_future_value',
          'levels.summary_future_note',
        ],
      },
      {
        id: 'layers',
        title: '3 Tầng Kiến Trúc',
        description: 'Mindset → Skill Set → Tool Set',
        keys: [
          'layers.eyebrow',
          'layers.eyebrow_icon',
          'layers.headline',
          'layers.headline_accent',
          'layers.subhead',
          'layers.cards',
          'layers.ship_eyebrow',
          'layers.ship_title',
          'layers.ship_description',
          'layers.ship_outcome_label',
          'layers.ship_outcome_value',
        ],
      },
      {
        id: 'skill',
        title: 'Skill Set',
        description: 'Tầng khác biệt cốt lõi của khoá',
        keys: [
          'skill.eyebrow',
          'skill.eyebrow_icon',
          'skill.headline',
          'skill.headline_accent',
          'skill.subhead',
          'skill.concept_title',
          'skill.points',
          'skill.examples_label',
          'skill.examples',
          'skill.examples_footer',
          'skill.claudekit_eyebrow',
          'skill.claudekit_title',
          'skill.claudekit_description',
          'skill.claudekit_bullets',
          'skill.claudekit_cta_label',
          'skill.claudekit_cta_sub',
        ],
      },
      {
        id: 'toolset',
        title: 'Tool Set & Repos',
        description: 'Google Stack + 5 repo case study',
        keys: [
          'toolset.eyebrow',
          'toolset.eyebrow_icon',
          'toolset.headline',
          'toolset.headline_accent',
          'toolset.subhead',
          'toolset.google_stack',
          'toolset.method_label',
          'toolset.method_steps',
          'toolset.repos',
          'toolset.repos_extra_label',
          'toolset.footer_note',
        ],
      },
      {
        id: 'clm',
        title: 'CLM Demo',
        description: 'Bằng chứng vibe coding hoạt động thật',
        keys: [
          'clm.eyebrow',
          'clm.eyebrow_icon',
          'clm.headline',
          'clm.headline_accent',
          'clm.subhead',
          'clm.demo_url',
          'clm.demo_title',
          'clm.demo_subtitle',
          'clm.demo_cards',
          'clm.roles_title',
          'clm.roles',
          'clm.note',
        ],
      },
    ],
  },
  {
    id: 'desire',
    icon: 'fa-heart',
    title: 'D — Desire',
    tagline: 'Khơi khao khát đăng ký',
    sections: [
      {
        id: 'roadmap',
        title: 'Lộ Trình 12 Buổi',
        description: '4 phase × 3 buổi mỗi phase',
        keys: [
          'roadmap.eyebrow',
          'roadmap.eyebrow_icon',
          'roadmap.headline',
          'roadmap.headline_gradient',
          'roadmap.headline_accent',
          'roadmap.subhead',
          'roadmap.phases',
          'roadmap.outcomes',
          'roadmap.honest_note',
        ],
      },
      {
        id: 'instructor',
        title: 'Giảng Viên & Bảo Trợ',
        description: '2 thẻ giới thiệu giảng viên + thầy Hoà',
        keys: [
          'instructor.eyebrow',
          'instructor.eyebrow_icon',
          'instructor.headline',
          'instructor.cards',
          'instructor.combo_note',
        ],
      },
    ],
  },
  {
    id: 'action',
    icon: 'fa-bullseye',
    title: 'A — Action',
    tagline: 'Chuyển thành hành động đăng ký',
    sections: [
      {
        id: 'pricing',
        title: 'Gói Học & Học Phí',
        description: 'Add/remove/sửa các gói dễ dàng',
        keys: [
          'pricing.eyebrow',
          'pricing.headline',
          'pricing.subhead',
          'pricing.start_date',
          'pricing.deadline',
          'pricing.tiers',
        ],
      },
      {
        id: 'form',
        title: 'Form Đăng Ký',
        description: 'Label các trường + thông báo thành công/lỗi',
        keys: [
          'form.headline',
          'form.subhead',
          'form.field_name',
          'form.field_email',
          'form.field_phone',
          'form.field_message',
          'form.submit_label',
          'form.success_message',
          'form.error_message',
        ],
      },
      {
        id: 'final_cta',
        title: 'CTA Cuối Trang',
        description: 'Thông điệp đóng + nút bấm cuối',
        keys: [
          'final_cta.headline',
          'final_cta.subhead',
          'final_cta.cta_label',
          'final_cta.cta_href',
          'final_cta.footer_note',
        ],
      },
      {
        id: 'faq',
        title: 'Câu Hỏi Thường Gặp',
        description: 'Add/remove/sửa câu hỏi tự do',
        keys: ['faq.headline', 'faq.items'],
      },
    ],
  },
  {
    id: 'misc',
    icon: 'fa-cog',
    title: 'Khác',
    tagline: 'Navbar, SEO, Footer',
    sections: [
      {
        id: 'navbar',
        title: 'Navbar',
        description: 'Menu trên đầu trang',
        keys: [
          'navbar.brand',
          'navbar.brand_sub',
          'navbar.cta_label',
          'navbar.cta_href',
          'navbar.links',
        ],
      },
      {
        id: 'seo',
        title: 'SEO',
        description: 'Title + meta description hiển thị Google',
        keys: ['seo.title', 'seo.description'],
      },
      {
        id: 'footer',
        title: 'Footer',
        description: 'Tagline, copyright, liên hệ',
        keys: ['footer.tagline', 'footer.copyright', 'footer.contacts'],
      },
    ],
  },
];

// Build a flat key → {groupId, sectionId} map for fast lookup +
// to detect orphan keys (added later but not yet grouped).
export function buildKeyIndex(): Map<string, { groupId: string; sectionId: string }> {
  const idx = new Map<string, { groupId: string; sectionId: string }>();
  for (const group of contentGroups) {
    for (const section of group.sections) {
      for (const key of section.keys) {
        idx.set(key, { groupId: group.id, sectionId: section.id });
      }
    }
  }
  return idx;
}
