# TÀI LIỆU KỸ THUẬT DỰ ÁN — PHUCTOANIT.ID.VN
**Website B2B + Mini-CRM + CMS song ngữ cho Sales Engineer & Solution Consultant**

| | |
|---|---|
| Phiên bản tài liệu | 1.0 |
| Vai trò soạn thảo | Solution Architect & Senior Database Engineer |
| Phạm vi | Phần 1: Software Architecture Document (SAD) · Phần 2: Database Design Document |
| Căn cứ | Mã nguồn thực tế đã audit: `index.html`, `js/*`, `sass/*`, `admin-portal/` (React 19 + Vite + Supabase), `api/*.js` (Vercel Serverless), `supabase/*.sql`, `admin-portal/supabase/setup.sql` |

---

# PHẦN 1 — SOFTWARE ARCHITECTURE DOCUMENT (SAD)

## 1. Tổng quan kiến trúc & Tech Stack

### 1.1. Lựa chọn mô hình kiến trúc

**Mô hình đề xuất: Serverless JAMstack kết hợp BaaS (Backend-as-a-Service), kiến trúc Modular Monolith ở tầng Admin.**

Không chọn Microservices, không chọn Monolithic truyền thống (server luôn-bật). Lý do dựa trên dữ liệu thực tế của dự án:

| Tiêu chí | Thực trạng dự án | Kết luận |
|---|---|---|
| Quy mô đội ngũ | 1 Solution Consultant kiêm Dev (không có team DevOps riêng) | Microservices đòi hỏi vận hành nhiều service độc lập → **quá tải vận hành, không phù hợp** |
| Số lượng entity nghiệp vụ | 14 bảng dữ liệu, 4 serverless function | Khối lượng nghiệp vụ nhỏ, chưa đủ ranh giới (bounded context) rõ rệt để tách service | 
| Lưu lượng truy cập | Website portfolio B2B, blog, form liên hệ — traffic thấp/trung bình, không có giao dịch real-time khối lượng lớn | Monolithic server 24/7 **lãng phí chi phí vận hành** (phải trả tiền server dù không có request) |
| Ngân sách vận hành | Dự án cá nhân/SME, cần tối ưu chi phí | Serverless (pay-per-execution) + Supabase free/pro tier là lựa chọn chi phí thấp nhất |
| Tốc độ triển khai | Cần ship nhanh, ít code backend tuỳ biến | BaaS (Supabase) cung cấp sẵn Auth, DB, Storage, Realtime, RLS → giảm 70% code backend phải tự viết |
| Khả năng mở rộng tương lai | Admin Portal đã tách thành SPA riêng biệt (`admin-portal/`), độc lập deploy với site chính | Đã có sẵn ranh giới vật lý để tách thành "service" riêng nếu cần scale sau này mà **không cần re-architect ngay từ đầu** |

**Kết luận kiến trúc theo 3 lớp:**
1. **Presentation Layer (2 ứng dụng frontend độc lập)**: Website công khai (Static HTML/SCSS/JS) + Admin Portal (React SPA)
2. **Application Layer (Serverless Functions)**: 4 Vercel Serverless Functions đóng vai trò "Backend-for-Frontend" (BFF) xử lý các nghiệp vụ cần giấu secret (Supabase service logic qua anon key, ký Cloudinary, gọi geo API)
3. **Data & Identity Layer (BaaS)**: Supabase (PostgreSQL + Auth + Storage + Row Level Security) đóng vai trò vừa là Database vừa là một phần Backend (business rule thực thi bằng Trigger/RPC/RLS ngay trong DB — mô hình **"Thin API, Fat Database"**)

> **Ghi chú kiến trúc quan trọng đã phát hiện trong code**: Phần lớn nghiệp vụ CRUD của Admin Portal (`admin-portal/src/lib/db.ts`) gọi **thẳng** Supabase JS SDK từ trình duyệt (client-side), **không** đi qua các serverless function trong `/api`. Điều này đúng với triết lý BaaS (giảm tầng trung gian), nhưng đồng nghĩa **toàn bộ việc phân quyền phải dựa 100% vào RLS Policy ở tầng Database** — không có tầng kiểm tra quyền nào khác ở giữa. Đây là điểm bắt buộc phải làm đúng tuyệt đối (xem mục 4.1).

### 1.2. Chi tiết Tech Stack hiện tại (đã xác nhận từ code) & đề xuất bổ sung

#### a) Frontend — Website công khai (`/`)
| Hạng mục | Công nghệ | Phiên bản |
|---|---|---|
| Markup | HTML5 tĩnh (`index.html`, `blog.html`, `blog-detail.html`) | — |
| Styling | SCSS (14 partials) biên dịch ra `style.css` | Dart Sass (biên dịch thủ công, đề xuất chuyển sang build script `npm run sass:watch`) |
| JavaScript | Vanilla JS ES6+ (không framework) | `script.js`, `i18n.js`, `banner.js`, `geo.js`, `site-stats.js`, `blog-list.js`, `blog-detail.js`, `posts-data.js` |
| Thư viện UI (CDN) | AOS (scroll animation), Swiper.js 11 (slider), Font Awesome 6 | Theo CDN hiện tại |
| Đa ngôn ngữ (i18n) | Tự viết tay bằng `data-i18n` attribute + object `translations{vi,en}` | — |

#### b) Frontend — Admin Portal (`admin-portal/`)
| Hạng mục | Công nghệ | Phiên bản (từ `package.json`) |
|---|---|---|
| Framework UI | React | `^19.3.1` |
| Ngôn ngữ | TypeScript | `~7.0.2` |
| Build tool | Vite | `^8.3.6` |
| CSS Framework | Tailwind CSS (qua `@tailwindcss/vite`) | `^4.3.5` |
| Routing | React Router DOM | `^7.18.6` |
| Rich Text Editor (CMS) | TipTap (`starter-kit`, `extension-table`, `extension-link`, `extension-youtube`, `extension-image`, `extension-underline`, `extension-text-align`) | `^3.35.2` |
| Supabase SDK | `@supabase/supabase-js` | `^2.119.2` |
| Icon | `lucide-react` | `^1.77.0` |
| Utility | `clsx`, `tailwind-merge` | `^2.1.1`, `^3.7.1` |
| Linter | `oxlint` | `^1.90.0` |

#### c) Backend — Application Layer
| Hạng mục | Công nghệ |
|---|---|
| Runtime | Vercel Serverless Functions (Node.js ≥ 18, native `fetch`) |
| Ngôn ngữ | JavaScript (ESM `export default async function handler(req,res)`) |
| Endpoint hiện có | `api/lead.js` (nhận lead), `api/geo.js` (định vị khách), `api/stats.js` (đếm view), `api/sign-cloudinary.js` (ký upload ảnh) |
| Kiểu kiến trúc API | REST-like, stateless, mỗi file = 1 function độc lập (FaaS) |

#### d) Database & BaaS
| Hạng mục | Công nghệ |
|---|---|
| RDBMS | **PostgreSQL 15** (quản lý bởi Supabase) |
| Authentication | **Supabase Auth (GoTrue)** — email/password, JWT (access + refresh token) |
| Authorization | **PostgreSQL Row Level Security (RLS)** theo role `anon` / `authenticated` |
| File Storage | **Supabase Storage**, bucket `media` (public read) |
| Business logic trong DB | PL/pgSQL Trigger (`on_lead_created`, `set_updated_at`) + RPC Function (`increment_views`, `is_admin`) |
| Extension | `pgcrypto` (sinh UUID) |

#### e) Dịch vụ bên thứ ba (Third-party Integration)
| Dịch vụ | Vai trò |
|---|---|
| **Cloudinary** | Lưu trữ & tối ưu ảnh (upload ký chữ ký SHA-1 từ `sign-cloudinary.js`) |
| **ipinfo.io / ip-api.com** | Fallback xác định vị trí địa lý khách khi thiếu Vercel Geo Header |
| **Formspree** | Kênh nhận form liên hệ cũ (đang được thay thế dần bởi `/api/lead` + Supabase) |
| **Google Search Console** | Xác minh quyền sở hữu site (SEO) |
| **Vercel** | Hosting + CDN Edge Network + CI/CD (auto deploy từ Git) cho cả 2 frontend |

#### f) Đề xuất bổ sung (hiện **chưa có** trong dự án — cần thiết khi scale)
| Hạng mục | Đề xuất | Lý do |
|---|---|---|
| **Caching** | **Upstash Redis** (serverless, tính phí theo request, tích hợp native với Vercel) | Cache kết quả `site_stats`, cache geo-lookup theo IP (giảm gọi lại ipinfo.io), cache danh sách `posts`/`services` công khai |
| **Message Queue / Async Job** | **Upstash QStash** hoặc **Supabase Database Webhooks** (trigger Postgres → gọi HTTP webhook) | Gửi email/Telegram thông báo lead mới mà **không chặn** response của `/api/lead` |
| **Email Service** | **Resend** hoặc **SendGrid** | Gửi email xác nhận cho khách hàng & cảnh báo nội bộ khi có lead mới |
| **Rate Limiting** | `@upstash/ratelimit` ở Edge Middleware | Chống spam form liên hệ, chống brute-force login |
| **Error Tracking** | **Sentry** (cả cho Vite app và Serverless Functions) | Theo dõi lỗi runtime production |
| **CI/CD kiểm thử** | GitHub Actions (lint + type-check + build trước khi Vercel deploy) | Hiện dự án dựa hoàn toàn vào Vercel auto-deploy, chưa có bước kiểm thử tự động |

---

## 2. Sơ đồ kiến trúc hệ thống (System Architecture Diagram)

```mermaid
graph TD
    subgraph CLIENT["🖥️ CLIENT LAYER"]
        VISITOR["Khách truy cập<br/>(Trình duyệt)"]
        ADMIN["Sales Engineer / Admin<br/>(Trình duyệt)"]
    end

    subgraph EDGE["☁️ VERCEL EDGE NETWORK (CDN + Hosting)"]
        STATIC["Static Site<br/>index.html / blog.html<br/>(HTML+SCSS+Vanilla JS)"]
        SPA["Admin Portal SPA<br/>React 19 + Vite<br/>(admin-portal/dist)"]
        subgraph FAAS["Vercel Serverless Functions (/api)"]
            F_LEAD["api/lead.js"]
            F_GEO["api/geo.js"]
            F_STATS["api/stats.js"]
            F_CLD["api/sign-cloudinary.js"]
        end
    end

    subgraph SUPABASE["🗄️ SUPABASE (BaaS)"]
        AUTH["Supabase Auth<br/>(GoTrue — JWT)"]
        PG[("PostgreSQL 15<br/>14 bảng + RLS + Trigger + RPC")]
        STORAGE["Supabase Storage<br/>(bucket: media)"]
    end

    subgraph THIRDPARTY["🌐 DỊCH VỤ BÊN THỨ BA"]
        CLOUDINARY["Cloudinary<br/>(CDN ảnh)"]
        GEOIP["ipinfo.io / ip-api.com"]
        FORMSPREE["Formspree (legacy)"]
    end

    VISITOR -->|"GET /"| STATIC
    VISITOR -->|"Submit Contact Form"| F_LEAD
    VISITOR -.->|"legacy fallback"| FORMSPREE
    STATIC -->|"fetch geo on load"| F_GEO
    STATIC -->|"fetch view count"| F_STATS
    STATIC -->|"SELECT public content\n(anon key, qua PostgREST)"| PG

    ADMIN -->|"Login (email/pass)"| SPA
    SPA -->|"signInWithPassword()"| AUTH
    AUTH -->|"Trả JWT"| SPA
    SPA -->|"CRUD leads/posts/...\n(JWT Bearer, qua supabase-js)"| PG
    SPA -->|"Request signed signature"| F_CLD
    SPA -->|"Upload ảnh trực tiếp (signed)"| CLOUDINARY

    F_LEAD -->|"INSERT INTO leads\n(service role / anon key)"| PG
    F_GEO -->|"fallback khi thiếu Vercel Header"| GEOIP
    F_STATS -->|"RPC increment_views()"| PG
    F_CLD -->|"Tạo chữ ký SHA-1\n(giữ API_SECRET phía server)"| CLOUDINARY

    PG -->|"Trigger on_lead_created"| PG
    PG <-->|"Public Read bucket"| STORAGE

    style PG fill:#2c2c2c,color:#fff
    style AUTH fill:#1f6feb,color:#fff
    style FAAS fill:#f5f5f5
```

**Diễn giải luồng chính:**
- **Khách truy cập (anon)**: chỉ đọc dữ liệu công khai qua RLS `anon` policy, hoặc ghi duy nhất 1 thao tác — tạo `lead` mới qua `/api/lead`.
- **Admin**: xác thực qua Supabase Auth, nhận JWT, mọi thao tác CRUD sau đó **đi thẳng từ browser đến PostgREST của Supabase** (không qua server trung gian của Vercel) — RLS là lớp bảo vệ duy nhất.
- **`/api/*`**: chỉ tồn tại cho 3 lý do: (1) che giấu secret (Cloudinary API Secret), (2) tổng hợp dữ liệu từ nguồn ngoài (Geo IP), (3) cho phép **anon** ghi dữ liệu có kiểm soát (lead) mà không cần cấp quyền INSERT trực tiếp qua SDK ở client (dù thực tế RLS đã cho phép anon insert trực tiếp — xem mục Security).

---

## 3. Luồng xử lý nghiệp vụ cốt lõi (Sequence Diagrams)

### 3.1. Luồng gửi Lead từ Contact Form (B2B Wizard 3 bước)

```mermaid
sequenceDiagram
    actor U as Khách truy cập
    participant W as Website (script.js)
    participant API as /api/lead.js (Vercel Function)
    participant SB as Supabase REST (PostgREST)
    participant DB as PostgreSQL (bảng leads)
    participant TRG as Trigger on_lead_created

    U->>W: Điền Form 3 bước (dịch vụ, thông tin, lời nhắn)
    W->>W: Validate client-side (name, phone, email, message)
    W->>API: POST /api/lead { name, phone, email, services[], message, ... }
    activate API
    API->>API: Validate server-side + chuẩn hoá services[]
    API->>API: Lấy visitor_location từ header x-vercel-ip-city/country (nếu form không gửi)
    API->>SB: POST /rest/v1/leads (apikey=ANON_KEY, Prefer: return=minimal)
    activate SB
    SB->>DB: INSERT INTO public.leads (...)
    activate DB
    DB->>TRG: AFTER INSERT trigger
    activate TRG
    TRG->>DB: INSERT INTO lead_activities (type='created', content='Lead được tạo từ website')
    deactivate TRG
    DB-->>SB: 201 Created
    deactivate DB
    SB-->>API: 201 / hoặc lỗi (ví dụ thiếu cột visitor_location)
    deactivate SB
    alt Lỗi do cột visitor_location chưa migrate
        API->>SB: Retry: POST lại KHÔNG có visitor_location,\nnhét vào internal_notes
        SB->>DB: INSERT (fallback payload)
        DB-->>SB: 201 Created
    end
    API-->>W: 200 { success: true, message: "Gửi yêu cầu thành công!" }
    deactivate API
    W-->>U: Hiện Toast "Gửi thành công"
```

### 3.2. Luồng Xác thực & Phân quyền Admin (Authentication/Authorization)

```mermaid
sequenceDiagram
    actor A as Admin (Sales Engineer)
    participant UI as Admin Portal (React SPA)
    participant AUTHCTX as useAuthState() Context
    participant GOTRUE as Supabase Auth (GoTrue)
    participant RLS as PostgreSQL RLS Engine
    participant DB as PostgreSQL (bảng leads/posts/...)

    A->>UI: Nhập email + password tại LoginPage
    UI->>AUTHCTX: signIn(email, password)
    AUTHCTX->>GOTRUE: auth.signInWithPassword({email, password})
    activate GOTRUE
    GOTRUE->>GOTRUE: Xác thực credential, kiểm tra user_metadata
    GOTRUE-->>AUTHCTX: { session: { access_token (JWT), refresh_token }, user }
    deactivate GOTRUE
    AUTHCTX->>AUTHCTX: supabase-js lưu session (localStorage) + auto refresh token
    AUTHCTX-->>UI: user, session cập nhật → AuthContext
    UI-->>A: Chuyển hướng vào /dashboard (AdminShell)

    Note over UI,DB: Mọi request sau đó supabase-js tự đính kèm header<br/>Authorization: Bearer <JWT>

    A->>UI: Vào LeadsPage → đổi trạng thái 1 lead
    UI->>DB: supabase.from('leads').update({status}).eq('id', leadId)
    DB->>RLS: Kiểm tra Policy "admin can update leads"\n(role = authenticated)
    activate RLS
    RLS->>RLS: auth.role() = 'authenticated' ? → TRUE (policy hiện tại CHƯA check role='admin')
    RLS-->>DB: CHO PHÉP UPDATE
    deactivate RLS
    DB-->>UI: { data: updated_lead }
    UI-->>A: Cập nhật UI + hiện Toast thành công
```

> ⚠️ **Phát hiện kiến trúc cần xử lý (chi tiết tại mục 4.1)**: Sequence trên cho thấy policy hiện tại (`to authenticated using (true)`) chỉ kiểm tra **đã đăng nhập**, chưa kiểm tra **có đúng là admin không**. Vì hệ thống hiện chỉ có 1 tài khoản admin duy nhất nên rủi ro thực tế thấp, nhưng về mặt kiến trúc **phải vá trước khi cho phép tạo thêm user thứ 2**.

### 3.3. Luồng CMS — Soạn bài viết kèm Upload ảnh (Cloudinary Signed Upload)

```mermaid
sequenceDiagram
    actor A as Admin
    participant ED as PostEditorPage (TipTap)
    participant API as /api/sign-cloudinary.js
    participant CLD as Cloudinary API
    participant DB as PostgreSQL (bảng posts)

    A->>ED: Chèn ảnh vào nội dung bài viết
    ED->>API: POST /api/sign-cloudinary { folder: "phuctoanit/posts" }
    activate API
    API->>API: timestamp = now()<br/>stringToSign = folder=...&timestamp=...+API_SECRET<br/>signature = SHA1(stringToSign)
    API-->>ED: { cloudName, apiKey, timestamp, folder, signature }
    deactivate API
    Note right of API: API_SECRET KHÔNG BAO GIỜ rời server —<br/>chỉ chữ ký (hash) được trả về client
    ED->>CLD: POST upload (file + apiKey + timestamp + signature)
    activate CLD
    CLD->>CLD: Verify signature khớp
    CLD-->>ED: { secure_url, public_id, ... }
    deactivate CLD
    ED->>ED: Chèn <img src=secure_url> vào nội dung TipTap (content_vi HTML)
    A->>ED: Nhấn "Xuất bản"
    ED->>DB: supabase.from('posts').insert/update({ content_vi, thumbnail, status: 'published', ... })
    DB-->>ED: { data: post }
    ED-->>A: Toast "Đã xuất bản"
```

---

## 4. Thiết kế Phi chức năng (Non-Functional Architecture)

### 4.1. Bảo mật (Security)

**a) Authentication**
- Cơ chế: **Supabase Auth (GoTrue)** — email/password, trả về **JWT** (access token TTL ngắn ~1h + refresh token), ký bằng HS256 với `JWT_SECRET` của project Supabase.
- `supabase-js` tự động lưu session và **auto-refresh token** trước khi hết hạn — không cần code thủ công.
- Public site (`anon`) **không cần đăng nhập** — dùng `anon key` (publishable, an toàn để lộ ra client).

**b) Authorization — RBAC qua Row Level Security**
- Model quyền hiện tại có 2 role của PostgREST: `anon` (khách công khai) và `authenticated` (đã login).
- **Phát hiện & khuyến nghị vá ngay**:
  1. Hàm `public.is_admin()` đã được định nghĩa (kiểm tra `user_metadata.role = 'admin'`) nhưng **không được áp dụng** trong bất kỳ policy nào — mọi policy hiện dùng `to authenticated using (true)`, nghĩa là **bất kỳ user nào có tài khoản (kể cả tự đăng ký nếu bật Signup)** đều có full quyền admin. Khuyến nghị: thay toàn bộ `using (true)` ở nhóm "admin full access" bằng `using (public.is_admin())`.
  2. Bảng `posts` (file `supabase/posts.sql`) có policy **`"Allow anon manage posts dev"`** cấp full quyền `INSERT/UPDATE/DELETE` cho role `anon` — đây là **policy debug còn sót lại**, phải **DROP ngay trước khi lên production** vì bất kỳ ai cũng có thể xoá/sửa toàn bộ blog.
  3. Tắt **Public Signup** trong Supabase Auth Dashboard (chỉ Admin được tạo user bằng tay / invite), tránh ai đó tự đăng ký rồi (do lỗ hổng #1) có full quyền.

**c) Bảo vệ Secret**
- `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (nếu dùng sau này) **chỉ tồn tại ở biến môi trường Vercel**, không bao giờ bundle vào frontend.
- Khuyến nghị: xoá giá trị **hard-code fallback** của `SUPABASE_URL`/`SUPABASE_ANON_KEY` trong `api/lead.js` (dù là anon key công khai, vẫn nên buộc đọc từ `process.env` để tránh lệ thuộc giá trị cũ khi key bị xoay vòng).

**d) Chống tấn công cơ bản**
| Nguy cơ | Hiện trạng | Khuyến nghị |
|---|---|---|
| **SQL Injection** | An toàn — toàn bộ query qua Supabase SDK/PostgREST (tham số hoá tự động), không có raw SQL động | Giữ nguyên; không viết raw SQL nối chuỗi trong function tương lai |
| **XSS (Stored)** | **Rủi ro cao**: `posts.content_vi/content_en` lưu HTML thô từ TipTap, render bằng `dangerouslySetInnerHTML` (admin preview) và nội dung thô ở `blog-detail.js` (public) | **Bắt buộc**: sanitize bằng `DOMPurify` cả 2 chiều — khi lưu (server-side sanitize trước INSERT) **và** khi hiển thị (client-side sanitize trước render) |
| **CSRF** | Rủi ro thấp — API dùng Bearer Token (không dựa vào cookie session) | Giữ nguyên cơ chế Bearer Token; nếu sau này thêm cookie-based session, bật `SameSite=Strict` |
| **CORS** | `api/*.js` đang set `Access-Control-Allow-Origin: '*'` cho mọi method kể cả POST | Thu hẹp còn domain production cụ thể (`https://phuctoanit.id.vn`, `https://admin.phuctoanit.id.vn`) |
| **Rate Limiting** | **Chưa có** ở `/api/lead` (nguy cơ spam lead ảo) và ở Supabase Auth login (nguy cơ brute-force) | Thêm Vercel Edge Middleware + `@upstash/ratelimit` (ví dụ: 5 request/phút/IP cho `/api/lead`); bật "Captcha" (hCaptcha/Turnstile) của Supabase Auth cho login |
| **Mã hoá dữ liệu** | Supabase mã hoá at-rest (AES-256) mặc định; mọi kết nối qua HTTPS/TLS | Giữ nguyên; không lưu dữ liệu nhạy cảm (số thẻ, mật khẩu thô) vào các cột `text` tự do |

### 4.2. Hiệu năng & Khả năng mở rộng (Performance & Scalability)

- **Caching tầng Edge**: Thêm header `Cache-Control: public, s-maxage=300, stale-while-revalidate=60` cho các response công khai không đổi thường xuyên (`posts`, `services`, `skills`, `case_studies`, `testimonials`) để Vercel Edge CDN cache, giảm tải PostgREST.
- **Caching tầng ứng dụng**: Đề xuất **Upstash Redis** cho 2 trường hợp nóng nhất theo code thực tế: (1) `site_stats.total_views` — hiện mỗi lượt xem đều gọi RPC tăng counter trực tiếp vào DB, nên gộp batch tăng mỗi N giây qua Redis rồi flush xuống Postgres; (2) kết quả `geo.js` theo IP — cache theo IP trong Redis TTL 1h để giảm số lần gọi `ipinfo.io` (vốn có giới hạn request/tháng ở gói free).
- **Database Connection Pooling**: Khi function `/api/*` scale ngang (nhiều instance serverless chạy song song), mỗi instance mở 1 connection Postgres riêng → dễ chạm giới hạn connection. Bắt buộc dùng **Supabase Connection Pooler (PgBouncer, transaction mode, cổng 6543)** cho mọi kết nối từ serverless function thay vì connection string trực tiếp cổng 5432.
- **Xử lý bất đồng bộ (Async)**: Trigger `on_lead_created` (đồng bộ, trong transaction) là đúng đắn cho ghi log nội bộ. Nhưng các tác vụ **tốn thời gian / phụ thuộc bên ngoài** (gửi email thông báo lead mới, gửi Zalo OA, ping CRM khác) phải tách ra **Supabase Database Webhook** (Postgres → gọi HTTP endpoint khi có `INSERT` trên `leads`) chạy **ngoài** transaction chính, tránh làm chậm response `/api/lead`.
- **Horizontal scaling**: Vercel Serverless Functions tự scale theo request (stateless) — không cần cấu hình thêm. Supabase (gói Pro trở lên) hỗ trợ **Read Replica** nếu truy vấn đọc (blog, danh sách dịch vụ) tăng mạnh — tách đọc sang replica, ghi vẫn vào primary.
- **Static Asset**: Ảnh nên chuyển hẳn sang Cloudinary (đã có pipeline ký sẵn) thay vì lưu `assets/images/` tĩnh trong repo, tận dụng tối ưu ảnh tự động (WebP/AVIF, resize theo device) của Cloudinary.

### 4.3. Logging & Monitoring

| Lớp | Công cụ hiện có | Đề xuất bổ sung |
|---|---|---|
| Serverless Function | `console.error()` có sẵn trong `api/lead.js`, `sign-cloudinary.js` → xem qua **Vercel Runtime Logs** | Tích hợp **Sentry** (`@sentry/node`) để có stack trace, alert tự động qua email/Slack khi lỗi 5xx |
| Database | Supabase Dashboard → **Postgres Logs**, **API Logs**, **Auth Logs** | Bật **Supabase Log Drains** đẩy log ra dịch vụ tập trung (Logflare/Datadog) nếu cần lưu trữ dài hạn |
| Frontend (SPA + Static) | Chưa có | **Vercel Analytics** + **Speed Insights** (theo dõi Core Web Vitals thực tế của khách B2B) |
| Uptime / Health check | Chưa có | **UptimeRobot** hoặc **Better Uptime** ping định kỳ `/api/stats` (endpoint nhẹ nhất) mỗi 5 phút, cảnh báo Telegram khi downtime |
| Business Alert | Chưa có (lead mới chỉ nằm im trong DB, admin phải tự vào xem) | Webhook Postgres → Telegram Bot / Zalo OA khi có `lead` mới trạng thái `new`, giúp Sales Engineer phản hồi khách trong "giờ vàng" |

---

# PHẦN 2 — DATABASE DESIGN DOCUMENT

## 1. Lựa chọn hệ quản trị CSDL

**Lựa chọn: PostgreSQL thuần (quan hệ) làm nền tảng chính, tận dụng JSONB để xử lý các nhu cầu "phi cấu trúc" — KHÔNG triển khai thêm NoSQL riêng biệt.**

Lý do dựa trên đặc điểm dữ liệu thực tế đã audit:

1. **Tính toàn vẹn quan hệ (Referential Integrity) là bắt buộc cho nghiệp vụ CRM**: `leads → lead_activities` và `leads → follow_ups` là quan hệ 1-N có `ON DELETE CASCADE`; `services → service_features`, `pricing_plans → pricing_plan_benefits` tương tự. Đây là nghiệp vụ "giao dịch" cần ràng buộc khoá ngoại chặt chẽ — RDBMS vượt trội NoSQL ở điểm này.
2. **Không có nhu cầu NoSQL thực sự**: Không có dữ liệu dạng document khổng lồ, không cần horizontal sharding, không có pattern truy vấn kiểu "biết trước key" (key-value) hay graph traversal. Toàn bộ dữ liệu có schema rõ ràng, số lượng bản ghi ở quy mô vừa (hàng nghìn–chục nghìn lead, bài viết).
3. **JSONB giải quyết phần "bán cấu trúc" ngay trong Postgres**: Các cột như `site_settings.social_links`, `site_settings.seo`, `site_about.strengths`, `posts.key_takeaways_vi/en` là mảng/object có cấu trúc thay đổi theo thời gian (thêm mạng xã hội mới, thêm key takeaway) — dùng `jsonb` trong Postgres cho phép **vừa linh hoạt như NoSQL, vừa truy vấn được bằng SQL/GIN index**, không cần vận hành thêm MongoDB/Firestore song song (tránh polyglot persistence không cần thiết với team 1 người).
4. **Supabase = PostgreSQL + BaaS trọn gói**: Đi kèm Auth, Storage, Realtime, RLS, PostgREST tự sinh API — giảm tối đa code backend phải tự viết, đúng với ràng buộc nguồn lực của dự án.
5. **Mảng (Array type)** cũng được tận dụng đúng chỗ: `leads.services text[]` — danh sách dịch vụ khách quan tâm, có GIN index hỗ trợ truy vấn `services @> ARRAY['...']`.

## 2. Sơ đồ thực thể kết hợp (ERD)

```mermaid
erDiagram
    LEADS ||--o{ LEAD_ACTIVITIES : "có nhiều"
    LEADS ||--o{ FOLLOW_UPS : "có nhiều"
    SERVICES ||--o{ SERVICE_FEATURES : "có nhiều"
    PRICING_PLANS ||--o{ PRICING_PLAN_BENEFITS : "có nhiều"

    LEADS {
        uuid id PK
        timestamptz created_at
        timestamptz updated_at
        text_array services
        text other_industry
        text name
        text company
        text phone
        text email
        text message
        lead_status status
        text internal_notes
        text poc_url
        text source
        timestamptz notified_at
    }

    LEAD_ACTIVITIES {
        uuid id PK
        uuid lead_id FK
        timestamptz created_at
        text type
        text content
        jsonb metadata
    }

    FOLLOW_UPS {
        uuid id PK
        timestamptz created_at
        uuid lead_id FK
        timestamptz scheduled_at
        text content
        text status
        timestamptz completed_at
    }

    SERVICES {
        uuid id PK
        int order_num
        text icon
        text title_vi
        text title_en
        text short_desc_vi
        text short_desc_en
        int sort_order
        boolean is_active
    }

    SERVICE_FEATURES {
        uuid id PK
        uuid service_id FK
        text text_vi
        text text_en
        int sort_order
    }

    PRICING_PLANS {
        uuid id PK
        text badge_vi
        text title_vi
        text title_en
        boolean is_featured
        int sort_order
        boolean is_active
    }

    PRICING_PLAN_BENEFITS {
        uuid id PK
        uuid plan_id FK
        text text_vi
        text text_en
        int sort_order
    }

    SKILLS {
        uuid id PK
        text icon
        text title_vi
        text title_en
        int sort_order
        boolean is_active
    }

    CASE_STUDIES {
        uuid id PK
        text title_vi
        text industry_vi
        text image_url
        text demo_url
        int sort_order
        boolean is_active
    }

    TESTIMONIALS {
        uuid id PK
        text name
        text quote_vi
        int sort_order
        boolean is_active
    }

    POSTS {
        uuid id PK
        text slug UK
        text title_vi
        text category
        text status
        int views_count
        timestamptz published_at
    }

    SITE_SETTINGS {
        smallint id PK "singleton = 1"
        text hotline
        text email
        jsonb social_links
        jsonb seo
    }

    SITE_ABOUT {
        smallint id PK "singleton = 1"
        text hero_title_vi
        jsonb strengths
    }

    SITE_STATS {
        text id PK "singleton = 'main'"
        bigint total_views
    }
```

> **Ghi chú về cấp độ quan hệ**: Dữ liệu thực tế của dự án hiện **chỉ có quan hệ 1-N** (leads↔activities, leads↔follow_ups, services↔features, pricing_plans↔benefits) và các **bảng độc lập/singleton** (`site_settings`, `site_about`, `site_stats` — ràng buộc `id` cố định bằng `CHECK (id = 1)` để đảm bảo **chỉ có đúng 1 dòng**, tương đương quan hệ 1-1 với "toàn bộ hệ thống"). **Chưa phát sinh quan hệ N-N** trong schema hiện tại vì không có bảng trung gian nào được định nghĩa. Nếu muốn mở rộng (ví dụ gắn nhiều Tag cho 1 Post, 1 Tag dùng cho nhiều Post), cần bổ sung bảng liên kết — xem đề xuất mở rộng ở cuối mục 3.

## 3. Chi tiết cấu trúc bảng (Data Dictionary)

### 3.1. ENUM TYPE: `lead_status`
`'new' | 'contacted' | 'poc_in_progress' | 'proposal_sent' | 'closed_won' | 'archived'`

### 3.2. Bảng `leads` — Khách hàng tiềm năng (Mini-CRM, bảng trung tâm)
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Định danh duy nhất của lead |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Thời điểm lead được tạo |
| `updated_at` | `timestamptz` | NOT NULL, default `now()`, auto-update qua trigger `set_updated_at` | Thời điểm cập nhật gần nhất |
| `services` | `text[]` | NOT NULL, default `'{}'` | Danh sách dịch vụ khách quan tâm (chọn nhiều) |
| `other_industry` | `text` | nullable | Ngành nghề khác (nếu không có trong danh sách chuẩn) |
| `name` | `text` | NOT NULL | Họ tên khách hàng |
| `company` | `text` | nullable | Tên công ty |
| `phone` | `text` | NOT NULL | Số điện thoại liên hệ |
| `email` | `text` | NOT NULL | Email liên hệ |
| `message` | `text` | NOT NULL | Nội dung yêu cầu tư vấn |
| `status` | `lead_status` | NOT NULL, default `'new'` | Trạng thái xử lý trong pipeline CRM |
| `internal_notes` | `text` | nullable | Ghi chú nội bộ của Sales Engineer |
| `poc_url` | `text` | nullable | Link bản demo/POC đã gửi cho khách |
| `source` | `text` | default `'website'` | Nguồn lead (website, zalo, referral...) |
| `notified_at` | `timestamptz` | nullable | Thời điểm đã gửi thông báo (email/Telegram) cho admin |

### 3.3. Bảng `lead_activities` — Nhật ký hoạt động trên từng Lead
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Định danh hoạt động |
| `lead_id` | `uuid` | **FK → `leads(id)` ON DELETE CASCADE**, NOT NULL | Lead liên quan |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Thời điểm ghi nhận |
| `type` | `text` | NOT NULL, CHECK IN (`created`,`status_changed`,`note_added`,`follow_up_created`,`follow_up_completed`,`info_updated`) | Loại hoạt động |
| `content` | `text` | NOT NULL | Mô tả hoạt động (hiển thị trên Timeline UI) |
| `metadata` | `jsonb` | nullable | Dữ liệu chi tiết đi kèm (ví dụ: `{from:'new', to:'contacted'}`) |

### 3.4. Bảng `follow_ups` — Lịch hẹn chăm sóc khách
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Định danh |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Thời điểm tạo lịch |
| `lead_id` | `uuid` | **FK → `leads(id)` ON DELETE CASCADE**, NOT NULL | Lead cần follow-up |
| `scheduled_at` | `timestamptz` | NOT NULL | Thời điểm hẹn liên hệ lại |
| `content` | `text` | NOT NULL | Nội dung cần làm |
| `status` | `text` | NOT NULL, default `'pending'`, CHECK IN (`pending`,`done`,`cancelled`) | Trạng thái lịch hẹn |
| `completed_at` | `timestamptz` | nullable | Thời điểm hoàn thành |

### 3.5. Bảng `site_settings` — Cấu hình chung của site (Singleton)
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `smallint` | PK, default `1`, **CHECK (id = 1)** | Ép buộc chỉ có đúng 1 dòng cấu hình |
| `hotline` | `text` | nullable | Số hotline hiển thị |
| `email` | `text` | nullable | Email liên hệ công khai |
| `address_vi` / `address_en` | `text` | nullable | Địa chỉ song ngữ |
| `partner_website` | `text` | nullable | Website đối tác liên kết |
| `social_links` | `jsonb` | NOT NULL, default `{}` | `{zalo, facebook, instagram, linkedin, tiktok, whatsapp}` |
| `seo` | `jsonb` | NOT NULL, default `{}` | `{meta_title_vi/en, meta_desc_vi/en, og_image_url}` |
| `updated_at` | `timestamptz` | NOT NULL, default `now()`, auto-update | Thời điểm cập nhật |

### 3.6. Bảng `site_about` — Nội dung giới thiệu/Hero (Singleton)
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `smallint` | PK, default `1`, CHECK (id = 1) | Singleton |
| `hero_title_vi/en` | `text` | nullable | Tiêu đề Hero section |
| `hero_tagline_vi/en` | `text` | nullable | Slogan |
| `about_desc_vi/en` | `text` | nullable | Mô tả giới thiệu bản thân |
| `work_philosophy_vi/en` | `text` | nullable | Triết lý làm việc |
| `strengths` | `jsonb` | NOT NULL, default `[]` | Mảng điểm mạnh `[{title, desc}, ...]` |
| `avatar_url` | `text` | nullable | Ảnh đại diện |
| `updated_at` | `timestamptz` | NOT NULL, default `now()`, auto-update | — |

### 3.7. Bảng `skills` — Kỹ năng chuyên môn
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `icon` | `text` | nullable | Đường dẫn file Lottie/icon |
| `title_vi` / `title_en` | `text` | NOT NULL | Tên kỹ năng song ngữ |
| `desc_vi` / `desc_en` | `text` | nullable | Mô tả ngắn |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |
| `is_active` | `boolean` | NOT NULL, default `true` | Ẩn/hiện trên site công khai |

### 3.8. Bảng `services` — Dịch vụ cung cấp
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `order_num` | `int` | NOT NULL | Số thứ tự nghiệp vụ |
| `icon` | `text` | nullable | Icon đại diện |
| `title_vi` / `title_en` | `text` | NOT NULL | Tên dịch vụ |
| `short_desc_vi` / `short_desc_en` | `text` | nullable | Mô tả ngắn |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị UI |
| `is_active` | `boolean` | NOT NULL, default `true` | Ẩn/hiện |

### 3.9. Bảng `service_features` — Tính năng con của từng Dịch vụ
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `service_id` | `uuid` | **FK → `services(id)` ON DELETE CASCADE**, NOT NULL | Dịch vụ cha |
| `text_vi` / `text_en` | `text` | NOT NULL | Nội dung gạch đầu dòng tính năng |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |

### 3.10. Bảng `case_studies` — Case Study / Portfolio
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `title_vi` / `title_en` | `text` | nullable | Tiêu đề case study |
| `industry_vi` / `industry_en` | `text` | NOT NULL | Ngành nghề khách hàng |
| `image_url` | `text` | nullable | Ảnh minh hoạ (Cloudinary URL) |
| `problem_vi/en`, `solution_vi/en`, `result_vi/en` | `text` | nullable | Nội dung 3 phần: Vấn đề – Giải pháp – Kết quả |
| `demo_url` | `text` | nullable | Link demo/POC công khai |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |
| `is_active` | `boolean` | NOT NULL, default `true` | Ẩn/hiện |

### 3.11. Bảng `testimonials` — Đánh giá của khách hàng
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `name` | `text` | NOT NULL | Tên người đánh giá |
| `role_vi` / `role_en` | `text` | nullable | Chức danh/công ty |
| `quote_vi` / `quote_en` | `text` | NOT NULL | Nội dung đánh giá |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |
| `is_active` | `boolean` | NOT NULL, default `true` | Ẩn/hiện |

### 3.12. Bảng `pricing_plans` — Gói dịch vụ/Bảng giá
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `badge_vi` / `badge_en` | `text` | nullable | Nhãn nổi bật (vd: "Phổ biến nhất") |
| `title_vi` / `title_en` | `text` | NOT NULL | Tên gói |
| `tagline_vi/en`, `audience_vi/en` | `text` | nullable | Slogan gói + đối tượng phù hợp |
| `cta_text_vi` / `cta_text_en` | `text` | nullable | Text nút Call-to-action |
| `is_featured` | `boolean` | NOT NULL, default `false` | Đánh dấu gói nổi bật |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |
| `is_active` | `boolean` | NOT NULL, default `true` | Ẩn/hiện |

### 3.13. Bảng `pricing_plan_benefits` — Quyền lợi của từng Gói giá
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `plan_id` | `uuid` | **FK → `pricing_plans(id)` ON DELETE CASCADE**, NOT NULL | Gói giá cha |
| `text_vi` / `text_en` | `text` | NOT NULL | Nội dung quyền lợi |
| `sort_order` | `int` | NOT NULL, default `0` | Thứ tự hiển thị |

### 3.14. Bảng `posts` — Bài viết Blog/Insights (song ngữ)
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | — |
| `slug` | `text` | **UNIQUE**, NOT NULL | Đường dẫn URL thân thiện SEO |
| `title_vi` | `text` | NOT NULL | Tiêu đề (bắt buộc có bản VI) |
| `title_en` | `text` | default `''` | Tiêu đề bản EN |
| `excerpt_vi` | `text` | NOT NULL | Mô tả ngắn hiển thị ở danh sách |
| `excerpt_en` | `text` | default `''` | — |
| `category` | `text` | NOT NULL, CHECK IN (`tu-van-giai-phap`,`ha-tang-bao-mat`,`case-study`,`chuyen-doi-so`) | Chuyên mục |
| `thumbnail` | `text` | NOT NULL | Ảnh đại diện |
| `thumbnail_alt` | `text` | default `''` | Alt text SEO |
| `read_time_vi` / `read_time_en` | `text` | NOT NULL, default `'5 phút đọc'`/`'5 min read'` | Thời gian đọc ước tính |
| `published_at` | `date` | NOT NULL, default `CURRENT_DATE` | Ngày xuất bản |
| `key_takeaways_vi` / `key_takeaways_en` | `jsonb` | NOT NULL, default `[]` | Mảng điểm nhấn bài viết |
| `content_vi` | `text` | NOT NULL | Nội dung HTML đầy đủ (từ TipTap) — **cần sanitize** |
| `content_en` | `text` | default `''` | — |
| `related_service` | `text` | NOT NULL, CHECK IN (`web-development`,`hosting-domain`,`email-server`,`custom-software`,`consulting-demo`) | Liên kết tới dịch vụ liên quan |
| `author_name` | `text` | NOT NULL, default `'Nguyễn Phúc Toàn'` | Tác giả |
| `author_role_vi` / `author_role_en` | `text` | NOT NULL | Chức danh tác giả |
| `author_avatar` | `text` | NOT NULL, default `'assets/images/user1.png'` | Ảnh tác giả |
| `is_featured` | `boolean` | NOT NULL, default `false` | Bài nổi bật |
| `status` | `text` | NOT NULL, default `'published'`, CHECK IN (`draft`,`published`,`archived`) | Trạng thái xuất bản |
| `views_count` | `int` | NOT NULL, default `0` | Lượt xem bài viết |
| `created_at` / `updated_at` | `timestamptz` | NOT NULL, default `now()` | Thời điểm tạo/sửa |

### 3.15. Bảng `site_stats` — Thống kê lượt xem toàn site (Singleton)
| Field | Data Type | Ràng buộc | Mô tả nghiệp vụ |
|---|---|---|---|
| `id` | `text` | PK, giá trị cố định `'main'` | Singleton row |
| `total_views` | `bigint` | NOT NULL, default `0` | Tổng lượt xem, tăng qua RPC `increment_views()` (security definer, bypass RLS) |
| `updated_at` | `timestamptz` | default `now()` | Lần tăng gần nhất |

### 3.16. Đề xuất mở rộng (chưa có trong schema hiện tại, đưa vào roadmap)
Để hỗ trợ tìm kiếm/lọc bài viết tốt hơn, đề xuất mô hình **N-N chuẩn** giữa `posts` và `tags`:
```sql
CREATE TABLE public.tags (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_vi text NOT NULL,
  name_en text NOT NULL
);

CREATE TABLE public.post_tags ( -- bảng trung gian N-N
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  tag_id  uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
```

## 4. Chiến lược tối ưu truy vấn (Indexing & Partitioning)

### 4.1. Index đã tồn tại trong migration (xác nhận từ code)
| Bảng | Index | Loại | Phục vụ truy vấn |
|---|---|---|---|
| `leads` | `idx_leads_status` | B-Tree | Lọc Kanban pipeline theo `status` (LeadsPage) |
| `leads` | `idx_leads_created_at (DESC)` | B-Tree | Sắp xếp danh sách lead mới nhất |
| `leads` | `idx_leads_services` | **GIN** | Truy vấn mảng `services @> ARRAY[...]` khi lọc theo dịch vụ quan tâm |
| `lead_activities` | `idx_lead_activities_lead_id (lead_id, created_at DESC)` | Composite B-Tree | Lấy Timeline của 1 lead, mới nhất trước (`LeadDetailPage`) |
| `follow_ups` | `idx_follow_ups_lead_id` | B-Tree | Lấy lịch follow-up theo lead |
| `follow_ups` | `idx_follow_ups_scheduled_at` | B-Tree | Trang `FollowUpsPage` liệt kê theo ngày hẹn |
| `follow_ups` | `idx_follow_ups_status` | B-Tree | Lọc `pending`/`done` |
| `service_features` | `idx_service_features_service_id` | B-Tree | Join lấy feature theo service |
| `pricing_plan_benefits` | `idx_pricing_benefits_plan_id` | B-Tree | Join lấy benefit theo plan |
| `posts` | `idx_posts_slug` | B-Tree | Tra cứu bài viết theo URL (`blog-detail.html`) |
| `posts` | `idx_posts_category` | B-Tree | Lọc theo chuyên mục |
| `posts` | `idx_posts_status_published (status, published_at DESC)` | Composite | Trang Blog công khai: chỉ lấy `published`, mới nhất trước |
| `posts` | `idx_posts_is_featured` | B-Tree | Lấy bài nổi bật cho trang chủ |

### 4.2. Đề xuất Index bổ sung (dựa trên pattern truy vấn thực tế chưa được tối ưu)
| Bảng | Index đề xuất | Lý do |
|---|---|---|
| `services`, `skills`, `case_studies`, `testimonials`, `pricing_plans` | **Composite Index** `(is_active, sort_order)` | Toàn bộ các bảng nội dung công khai đều truy vấn theo pattern `WHERE is_active = true ORDER BY sort_order` (xác nhận qua RLS policy `"public can read active ..."` + UI hiển thị theo thứ tự) — hiện **chưa có index nào** cho các bảng này, mỗi lần tải trang chủ đang phải Seq Scan |
| `leads` | Composite `(status, created_at DESC)` | `LeadsPage` thường lọc đồng thời theo trạng thái pipeline VÀ sắp xếp theo ngày tạo — gộp 2 index đơn hiện tại (`status`, `created_at`) thành 1 composite sẽ nhanh hơn khi filter kết hợp |
| `leads` | Index thường (hoặc `pg_trgm` GIN nếu cần fuzzy search) trên `(phone)` và `(email)` | Tính năng tìm nhanh lead theo SĐT/email (thường gặp khi khách gọi lại) chưa có index, hiện phải Seq Scan toàn bảng |
| `follow_ups` | Composite `(status, scheduled_at)` | `FollowUpsPage` cần lấy các follow-up `pending` sắp tới hạn, sắp xếp theo ngày — gộp 2 điều kiện lọc |
| `posts` | **GIN full-text search** trên `to_tsvector('simple', title_vi || ' ' || excerpt_vi)` | Khi có tính năng tìm kiếm bài viết, tránh `ILIKE '%...%'` (luôn Seq Scan) |

### 4.3. Chiến lược Partitioning

**Kết luận: CHƯA CẦN partition ở giai đoạn hiện tại.** Partitioning (phân vùng bảng) chỉ mang lại lợi ích rõ rệt khi một bảng đạt quy mô hàng chục triệu dòng trở lên; với một website B2B/portfolio cá nhân, số lượng `leads` dự kiến ở mức hàng trăm–vài nghìn/năm — áp dụng partition ngay sẽ là **over-engineering**, tăng độ phức tạp vận hành không cần thiết.

**Ngưỡng kích hoạt & kế hoạch cho tương lai (ghi nhận để chủ động, không triển khai ngay):**
- Khi `lead_activities` vượt mốc **~5 triệu dòng** (bảng log tăng nhanh nhất vì mỗi thay đổi trạng thái đều ghi 1 dòng) → áp dụng **Range Partitioning theo tháng** trên cột `created_at` (`PARTITION BY RANGE (created_at)`), giữ dữ liệu 12 tháng gần nhất ở partition "nóng", các tháng cũ hơn có thể archive sang bảng lạnh hoặc Cold Storage.
- Khi `leads` vượt mốc **~1 triệu dòng** → cân nhắc Range Partition theo năm (`created_at`), kết hợp archive các lead đã `archived`/`closed_won` quá 2 năm sang bảng lịch sử riêng để giữ bảng chính gọn nhẹ, tối ưu tốc độ Dashboard KPI.
- `posts` và các bảng nội dung tĩnh (`skills`, `services`, `case_studies`...) **không bao giờ cần partition** — bản chất là bảng cấu hình/nội dung, số dòng luôn ở mức hàng chục–hàng trăm.

---

*Hết tài liệu. Hai tài liệu trên phản ánh đúng hiện trạng mã nguồn đã audit (không suy đoán entity ngoài schema thực tế) và bổ sung khuyến nghị kỹ thuật ở các điểm rủi ro cụ thể đã phát hiện trong quá trình review.*
