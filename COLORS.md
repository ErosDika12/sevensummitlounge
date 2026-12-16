# Colors

Every color that differs from the original project, sorted by role. Line numbers are those of the original stylesheets.

## Palette

| Name | Value | Role |
|---|---|---|
| `--bg` | #F5F2EC | page background (about 60%) |
| `--navy`, `--ink` | #0E2A47 | headings, main text, header, footer, dark sections (about 30%) |
| `--navy-line` | #2A4765 | hairlines on navy |
| `--orange` | #D9653B | buttons, active states, key highlights (about 10%) |
| `--orange-soft` | #E27A53 | button hover |
| `--on-orange` | #081A2D | text and icons on orange |
| `--cream` | #EAE4D8 | soft neutral surface (icon tiles, empty photo frames) |
| `--line` | #DDD6C8 | borders |
| `--muted` | #566170 | secondary text |

## Contrast (WCAG AA: 4.5 for body text, 3 for large text and icons)

| Pair | Ratio |
|---|---|
| Navy text on off-white (#0E2A47 on #F5F2EC) | 13.04 |
| Navy text on white cards (#0E2A47 on #FFFFFF) | 14.57 |
| Navy on cream (#0E2A47 on #EAE4D8) | 11.51 |
| Muted text on off-white (#566170 on #F5F2EC) | 5.63 |
| Muted text on cream (#566170 on #EAE4D8) | 4.97 |
| Muted text on white (#566170 on #FFFFFF) | 6.29 |
| Button text on orange (#081A2D on #D9653B) | 4.91 |
| Button text on hover orange (#081A2D on #E27A53) | 5.97 |
| Off-white text on navy (#F5F2EC on #0E2A47) | 13.04 |
| Muted text on navy (#C3CDD8 on #0E2A47) | 9.05 |
| Orange underline or icon on navy (#D9653B on #0E2A47) | 4.08 |
| Orange button edge on off-white (non-text, 3) (#D9653B on #F5F2EC) | 3.20 |
| Saved message (#1F6B3A on #E8F5EC) | 5.80 |
| Error message on white (#B42318 on #FFFFFF) | 6.57 |

Orange is never used for body text on a light background (3.2). Text links are navy with an orange underline.

## Every change (171)

| File | Line | Selector | Property | Old | New | Role |
|---|---|---|---|---|---|---|
| styles.css | 16 | `:root` | --bg | `#faf6ed` | `#F5F2EC` | page background |
| styles.css | 18 | `:root` | --green | `#1d4232` | `removed` | replaced by --navy and --orange |
| styles.css | 19 | `:root` | --green-soft | `#2c5a45` | `removed` | replaced by --navy and --orange |
| styles.css | 20 | `:root` | --cream | `#f3ecdb` | `#EAE4D8` | neutral surface |
| styles.css | 21 | `:root` | --ink | `#2b2620` | `#0E2A47` | main text |
| styles.css | 22 | `:root` | --muted | `#6f6657` | `#566170` | muted text |
| styles.css | 23 | `:root` | --line | `#e6ddc9` | `#DDD6C8` | borders |
| styles.css | 24 | `:root` | --whatsapp | `#1f7a45` | `removed` | replaced by --navy and --orange |
| styles.css | 27 | `:root` | --shadow | `0 2px 12px rgba(43, 38, 32, 0.08)` | `0 2px 12px rgba(14, 42, 71, 0.08)` | heading, text, dark surface or shadow |
| styles.css | 28 | `:root` | --shadow-hover | `0 4px 18px rgba(43, 38, 32, 0.11)` | `0 4px 18px rgba(14, 42, 71, 0.11)` | heading, text, dark surface or shadow |
| styles.css | 79 | `h1, h2, h3` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 97 | `a` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 147 | `.btn-primary` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 148 | `.btn-primary` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 152 | `.btn-primary:hover` | background | `var(--green-soft)` | `var(--orange-soft)` | button / highlight |
| styles.css | 153 | `.btn-primary:hover` | box-shadow | `0 2px 10px rgba(29, 66, 50, 0.18)` | `0 2px 10px rgba(14, 42, 71, 0.18)` | heading, text, dark surface or shadow |
| styles.css | 158 | `.btn-outline` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 159 | `.btn-outline` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 164 | `.btn-outline:hover` | border-color | `var(--green-soft)` | `var(--orange)` | button / highlight |
| styles.css | 169 | `.btn-light` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 192 | `.topbar` | background | `rgba(250, 246, 237, 0.95)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 194 | `.topbar` | border-bottom | `1px solid var(--line)` | `1px solid var(--navy-line)` | heading, text, dark surface or shadow |
| styles.css | 211 | `.topbar-brand` | color | `var(--green)` | `#F5F2EC` | text on navy |
| styles.css | 265 | `.lang-switch button.active` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 266 | `.lang-switch button.active` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 280 | `.bottomnav` | background | `rgba(255, 255, 255, 0.98)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 282 | `.bottomnav` | border-top | `1px solid var(--line)` | `1px solid var(--navy-line)` | heading, text, dark surface or shadow |
| styles.css | 283 | `.bottomnav` | box-shadow | `0 -4px 20px rgba(43, 38, 32, 0.08)` | `0 -4px 20px rgba(14, 42, 71, 0.08)` | heading, text, dark surface or shadow |
| styles.css | 297 | `.bottomnav-item` | color | `var(--muted)` | `#C3CDD8` | muted text on navy |
| styles.css | 313 | `.bottomnav-item.active` | color | `var(--green)` | `#F5F2EC` | text on navy |
| styles.css | 317 | `.bottomnav-item.active .bottomnav-icon` | background | `var(--cream)` | `var(--orange)` | button / highlight |
| styles.css | 339 | `.hero` | background | `#18211a` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 401 | `.hero-mute-btn` | background | `rgba(24, 33, 26, 0.55)` | `rgba(14, 42, 71, 0.55)` | heading, text, dark surface or shadow |
| styles.css | 408 | `.hero-mute-btn:hover` | background | `rgba(24, 33, 26, 0.75)` | `rgba(14, 42, 71, 0.75)` | heading, text, dark surface or shadow |
| styles.css | 416 | `.hero-content` | background | `linear-gradient(to top, rgba(24, 33, 26, 0.92) 0%, rgba(24, 33, 26, 0.6) 50%, transparent 100%)` | `linear-gradient(to top, rgba(14, 42, 71, 0.92) 0%, rgba(14, 42, 71, 0.6) 50%, transparent 100%)` | heading, text, dark surface or shadow |
| styles.css | 429 | `.hero-tagline` | color | `#e8dfc8` | `#EAE4D8` | text on navy |
| styles.css | 437 | `.hero-text` | color | `#f4efe3` | `#F5F2EC` | text on navy |
| styles.css | 504 | `.highlight-icon` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 637 | `.menu-type button.active` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 638 | `.menu-type button.active` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 690 | `.chips button.active` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 691 | `.chips button.active` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 764 | `.menu-item-price` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 842 | `.lightbox` | background | `rgba(20, 18, 14, 0.92)` | `rgba(8, 26, 45, 0.92)` | neutral or status |
| styles.css | 941 | `.video-placeholder` | background | `linear-gradient(145deg, var(--cream), #e8dfd0)` | `linear-gradient(145deg, var(--cream), #DDD6C8)` | neutral surface or border |
| styles.css | 950 | `.video-play` | background | `rgba(29, 66, 50, 0.35)` | `rgba(14, 42, 71, 0.55)` | heading, text, dark surface or shadow |
| styles.css | 1026 | `.page.page-about .about-quote` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1077 | `.contact-channel:hover` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 1087 | `.contact-channel-icon` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1122 | `.contact-info-row svg` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1208 | `.topbar-nav a` | color | `var(--ink)` | `#F5F2EC` | text on navy |
| styles.css | 1214 | `.topbar-nav a:hover` | color | `var(--green)` | `#F5F2EC` | text on navy |
| styles.css | 1218 | `.topbar-nav a.active` | color | `var(--green)` | `#F5F2EC` | text on navy |
| styles.css | 1219 | `.topbar-nav a.active` | border-bottom-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 1283 | `.menu-item:hover` | border-color | `#ddd3be` | `#C9C0AF` | neutral or status |
| styles.css | 1521 | `.menu-browse .menu-back-btn` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1550 | `.menu-root-card` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1568 | `.menu-root-icon` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1615 | `.menu-cat-card-icon` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1628 | `.menu-products-title` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1649 | `.menu-product-card` | box-shadow | `0 4px 16px rgba(43, 38, 32, 0.07)` | `0 4px 16px rgba(14, 42, 71, 0.07)` | heading, text, dark surface or shadow |
| styles.css | 1686 | `.menu-product-placeholder` | background | `linear-gradient(145deg, var(--cream), #e8dfcb)` | `linear-gradient(145deg, var(--cream), #DDD6C8)` | neutral surface or border |
| styles.css | 1708 | `.menu-product-name` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 1855 | `.preview-modal-backdrop` | background | `rgba(20, 18, 14, calc(0.88 * var(--backdrop-opacity, 1)))` | `rgba(8, 26, 45, calc(0.88 * var(--backdrop-opacity, 1)))` | neutral or status |
| styles.css | 2023 | `.preview-modal-category` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 2043 | `.preview-modal-price` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 2480 | `.menu-item-hit:focus-visible` | outline | `3px solid var(--green)` | `3px solid var(--orange)` | button / highlight |
| styles.css | 2485 | `.menu-item-card:has(.menu-item-hit:active)` | border-color | `var(--green-soft)` | `var(--orange)` | button / highlight |
| styles.css | 2504 | `.menu-day-title` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 2636 | `.mv-menu` | background | `rgba(20, 16, 12, 0.85)` | `rgba(8, 26, 45, 0.85)` | neutral or status |
| styles.css | 2677 | `.mv-card-media` | background | `#1a1714` | `#081A2D` | neutral or status |
| styles.css | 2712 | `.mv-card-category` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 2732 | `.mv-card-body p.mv-card-note` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 2744 | `.mv-card--dark` | background | `#141210` | `#081A2D` | neutral or status |
| styles.css | 2938 | `.menu-top-btn` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 2939 | `.menu-top-btn` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 3010 | `.gallery-card img` | background | `var(--surface-2, #f3efe6)` | `var(--cream)` | neutral surface or border |
| styles.css | 3045 | `.footer` | border-top | `1px solid var(--line)` | `1px solid var(--navy-line)` | heading, text, dark surface or shadow |
| styles.css | 3046 | `.footer` | color | `var(--muted)` | `#C3CDD8` | muted text on navy |
| styles.css | 3056 | `.footer-slogan` | color | `var(--ink)` | `#F5F2EC` | text on navy |
| styles.css | 3076 | `.footer-legal a` | color | `var(--green)` | `#F5F2EC` | text on navy |
| styles.css | 3086 | `.footer-sep` | color | `var(--line)` | `#5E728A` | decorative separator on navy |
| styles.css | 3168 | `.home-rot-cat` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 3310 | `.tl-photo-empty` | background | `repeating-linear-gradient(135deg, var(--cream) 0 10px, #ece3d0 10px 20px)` | `repeating-linear-gradient(135deg, var(--cream) 0 10px, #DDD6C8 10px 20px)` | neutral surface or border |
| styles.css | 3333 | `.tl-arrow` | background | `var(--surface, #fff)` | `var(--surface)` | neutral or status |
| styles.css | 3334 | `.tl-arrow` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 3366 | `.tl-fill` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3399 | `.tl-dot` | background | `var(--surface, #fff)` | `var(--surface)` | neutral or status |
| styles.css | 3404 | `.tl-year.is-past .tl-dot` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3405 | `.tl-year.is-active .tl-dot` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3405 | `.tl-year.is-active .tl-dot` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3413 | `.tl-year.is-active .tl-year-label` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 3446 | `.topbar-call-icon` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3447 | `.topbar-call-icon` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 3465 | `.footer-credit` | color | `var(--muted)` | `#C3CDD8` | muted text on navy |
| styles.css | 3527 | `.ballina-morning-group > strong` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 3534 | `.tl-admin-row` | background | `var(--surface, #fff)` | `var(--surface)` | neutral or status |
| styles.css | 3541 | `.tl-status.is-published` | color | `#1d4232` | `#1F6B3A` | status: published |
| styles.css | 3545 | `.tl-editor` | border | `2px solid var(--green)` | `2px solid var(--orange)` | button / highlight |
| styles.css | 3557 | `.tl-preview` | background | `var(--bg, #faf6ed)` | `var(--bg)` | page background |
| styles.css | 3574 | `.ballina-morning-period` | background | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3574 | `.ballina-morning-period` | color | `#fff` | `var(--on-orange)` | text on orange |
| styles.css | 3577 | `.ballina-morning-card` | background | `var(--surface, #fff)` | `var(--surface)` | neutral or status |
| styles.css | 3578 | `.ballina-morning-card.is-on` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| styles.css | 3578 | `.ballina-morning-card.is-on` | box-shadow | `0 0 0 2px rgba(29, 66, 50, 0.18)` | `0 0 0 2px rgba(217, 101, 59, 0.18)` | neutral or status |
| styles.css | 3600 | `.home-draft-btn` | background | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| styles.css | 3601 | `.home-draft-btn` | color | `#fff` | `#F5F2EC` | text on navy |
| styles.css | 3614 | `.home-draft-icon` | background | `#e8b23a` | `var(--orange)` | button / highlight |
| styles.css | 3615 | `.home-draft-icon` | color | `#2b2620` | `var(--on-orange)` | text on orange |
| styles.css | 3620 | `.home-draft-btn:focus-visible` | outline | `3px solid #e8b23a` | `3px solid var(--orange)` | button / highlight |
| styles.css | 3636 | `.media-placeholder` | background | `#f3ecdd` | `var(--cream)` | neutral surface or border |
| styles.css | 3637 | `.media-placeholder` | border | `1px solid #e2d6bf` | `1px solid #C9C0AF` | neutral border |
| styles.css | 3639 | `.media-placeholder` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 8 | `.admin-loading, .admin-login` | background | `linear-gradient(160deg, #f4f7f2 0%, #eef2ea 100%)` | `var(--bg)` | page background |
| admin.css | 26 | `.admin-login-card` | box-shadow | `0 18px 50px rgba(26, 58, 34, 0.1)` | `0 18px 50px rgba(14, 42, 71, 0.1)` | heading, text, dark surface or shadow |
| admin.css | 59 | `.admin-login-card input` | background | `#fafcfa` | `#fff` | neutral or status |
| admin.css | 64 | `.admin-login-card input:focus` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 65 | `.admin-login-card input:focus` | box-shadow | `0 0 0 3px rgba(45, 90, 61, 0.12)` | `0 0 0 3px rgba(217, 101, 59, 0.2)` | neutral or status |
| admin.css | 79 | `.admin-login-btn, .admin-primary-btn` | background | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 80 | `.admin-login-btn, .admin-primary-btn` | color | `#fff` | `var(--on-orange)` | text on orange |
| admin.css | 117 | `.btn-primary` | background | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 118 | `.btn-primary` | color | `#fff` | `var(--on-orange)` | text on orange |
| admin.css | 119 | `.btn-primary` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 123 | `.btn-primary:hover:not(:disabled)` | background | `var(--green-soft)` | `var(--orange-soft)` | button / highlight |
| admin.css | 128 | `.btn-outline` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 129 | `.btn-outline` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 133 | `.btn-outline:hover:not(:disabled)` | background | `#edf5ef` | `var(--cream)` | neutral surface or border |
| admin.css | 144 | `.admin-shell` | background | `#f6f8f4` | `var(--bg)` | page background |
| admin.css | 156 | `.admin-sidebar` | background | `#1f3d28` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 277 | `.admin-msg` | color | `var(--green)` | `#1F6B3A` | status: saved |
| admin.css | 318 | `.admin-card` | box-shadow | `0 8px 24px rgba(26, 58, 34, 0.06)` | `0 8px 24px rgba(14, 42, 71, 0.06)` | heading, text, dark surface or shadow |
| admin.css | 324 | `.admin-card:hover` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 326 | `.admin-card:hover` | box-shadow | `0 12px 28px rgba(26, 58, 34, 0.1)` | `0 12px 28px rgba(14, 42, 71, 0.1)` | heading, text, dark surface or shadow |
| admin.css | 336 | `.admin-card-icon` | background | `#edf5ef` | `var(--cream)` | neutral surface or border |
| admin.css | 337 | `.admin-card-icon` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 360 | `.admin-form` | box-shadow | `0 8px 24px rgba(26, 58, 34, 0.04)` | `0 8px 24px rgba(14, 42, 71, 0.04)` | heading, text, dark surface or shadow |
| admin.css | 390 | `.admin-form input, .admin-form textarea, .admin-form select` | background | `#fafcfa` | `#fff` | neutral or status |
| admin.css | 397 | `.admin-form input:focus, .admin-form textarea:focus, .admin-form select:focus` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 508 | `.admin-tabs button.active` | background | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 509 | `.admin-tabs button.active` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 510 | `.admin-tabs button.active` | color | `#fff` | `var(--on-orange)` | text on orange |
| admin.css | 595 | `.admin-info-box` | box-shadow | `0 8px 24px rgba(26, 58, 34, 0.04)` | `0 8px 24px rgba(14, 42, 71, 0.04)` | heading, text, dark surface or shadow |
| admin.css | 641 | `.admin-topbar` | background | `#1f3d28` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 690 | `.admin-mobile-nav` | box-shadow | `0 -8px 24px rgba(26, 58, 34, 0.08)` | `0 -8px 24px rgba(14, 42, 71, 0.08)` | heading, text, dark surface or shadow |
| admin.css | 713 | `.admin-mobile-nav a.active` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 714 | `.admin-mobile-nav a.active` | background | `#edf5ef` | `var(--cream)` | neutral surface or border |
| admin.css | 808 | `.admin-notif-meta strong` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 921 | `.admin-notif-head button` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 942 | `.admin-notif-panel li.unread` | background | `#f4faf5` | `#FBEFE9` | highlight: unread |
| admin.css | 1112 | `.password-toggle:hover, .password-toggle:focus-visible` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 1115 | `.password-toggle:focus-visible` | outline | `2px solid var(--green)` | `2px solid var(--orange)` | button / highlight |
| admin.css | 1148 | `.gal-card-media` | background | `#f1ede4` | `var(--cream)` | neutral surface or border |
| admin.css | 1164 | `.gal-badge` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 1264 | `.gal-editor textarea:focus` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 1274 | `.gal-editor input:focus, .gal-editor select:focus` | border-color | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 1309 | `.admin-add-btn` | background | `var(--green)` | `var(--orange)` | button / highlight |
| admin.css | 1310 | `.admin-add-btn` | color | `#fff` | `var(--on-orange)` | text on orange |
| admin.css | 1317 | `.admin-add-btn:focus-visible` | outline | `3px solid var(--green)` | `3px solid var(--orange)` | button / highlight |
| admin.css | 1364 | `.admin-section-title` | color | `var(--muted, #6b6b6b)` | `var(--muted)` | muted text |
| admin.css | 1405 | `.ballina-cards` | border | `1px solid var(--line, #ddd)` | `1px solid var(--line)` | neutral surface or border |
| admin.css | 1434 | `.story-picker button` | background | `#f3efe6` | `var(--cream)` | neutral surface or border |
| admin.css | 1452 | `.video-picker-order` | background | `var(--green, #2f4a2f)` | `var(--orange)` | button / highlight |
| admin.css | 1453 | `.video-picker-order` | color | `#fff` | `var(--on-orange)` | text on orange |
| admin.css | 1459 | `.story-picker button.active` | border-color | `var(--green, #2f4a2f)` | `var(--orange)` | button / highlight |
| admin.css | 1563 | `.gal-media-empty` | background | `#f3f2ee` | `var(--cream)` | neutral surface or border |
| admin.css | 1692 | `.legal-footer-preview` | background | `#fbfaf7` | `var(--bg)` | page background |
| admin.css | 1699 | `.legal-footer-links` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 1709 | `.legal-page-link` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
| admin.css | 1739 | `.admin-list-row .menu-list-thumb` | background | `#f3ecdd` | `var(--cream)` | neutral surface or border |
| admin.css | 1749 | `.menu-edit-photo > .gal-edit-empty` | background | `#f3ecdd` | `var(--cream)` | neutral surface or border |
| admin.css | 1751 | `.admin-list-row .menu-list-thumb .media-placeholder, .admin-list-row .menu-list-thumb .media-placeholder span` | color | `var(--green)` | `var(--navy)` | heading, text, dark surface or shadow |
