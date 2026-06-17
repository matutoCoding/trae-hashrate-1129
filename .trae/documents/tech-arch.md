## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (React + TypeScript)"
        A["企业微信H5容器"] --> B["应用外壳 (App Shell)"]
        B --> C["路由层 (React Router)"]
        C --> D["页面组件层"]
        D --> E["业务组件层"]
        E --> F["状态管理层 (Zustand)"]
    end
    
    subgraph "业务逻辑层"
        G["球场排期模块"] --> H["数据服务 (Service)"]
        I["周期生成模块"] --> H
        J["优惠计算模块"] --> H
        K["账单生成模块"] --> H
        L["拼场撮合模块"] --> H
    end
    
    subgraph "数据层"
        M["Mock数据层"] --> N["本地存储 (LocalStorage)"]
        O["API适配层"] --> P["企业微信API"]
    end
    
    subgraph "工具层"
        Q["日期时间工具"]
        R["优惠计算引擎"]
        S["表单校验工具"]
        T["UI组件库 (Headless UI)"]
    end
    
    F --> H
    H --> M
    H --> O
    E --> T
    H --> Q
    H --> R
    D --> S
```

## 2. 技术描述

### 2.1 技术栈选型
- **前端框架**：React@18.2.0 + TypeScript@5.4.0
- **构建工具**：Vite@5.2.0
- **样式方案**：TailwindCSS@3.4.0 + CSS Variables
- **路由管理**：React Router@6.22.0
- **状态管理**：Zustand@4.5.0（轻量级，适合企业微信应用）
- **UI组件**：Headless UI@1.7.0 + Heroicons@2.1.0
- **日期处理**：date-fns@3.3.0（轻量且支持tree-shaking）
- **拖拽交互**：@dnd-kit/core@6.1.0（用于优惠排序、日历拖拽）
- **后端服务**：无独立后端，使用Mock数据 + LocalStorage持久化
- **企业微信集成**：预留API适配层，支持后续对接企业微信JS-SDK

### 2.2 核心设计决策
1. **单页应用架构**：所有模块在前端完成，减少网络依赖，适配企业微信环境
2. **领域驱动设计**：按业务模块划分代码结构，每个模块独立管理状态和逻辑
3. **优惠计算引擎**：独立的计算模块，支持可配置的优惠顺序和负值兜底
4. **响应式布局**：TailwindCSS断点系统，一套代码适配桌面端和移动端
5. **Mock数据驱动**：内置完整的Mock数据，开箱即可演示全部功能

## 3. 路由定义

| 路径 | 页面名称 | 模块归属 | 说明 |
|------|----------|----------|------|
| /dashboard | 首页仪表盘 | 数据概览 | 今日数据统计、快捷操作入口 |
| /courts | 球场管理 | 球场排期 | 球场资源列表、新增编辑球场 |
| /schedule | 排期日历 | 球场排期 | 周/月视图排期、拖拽订场 |
| /rules | 周期规则 | 周期生成 | 周期规则列表、规则配置、批量生成 |
| /bookings | 订场记录 | 周期生成 | 订场记录列表、编辑单次记录 |
| /promotions | 优惠配置 | 优惠计算 | 优惠类型管理、优先级排序 |
| /calculator | 优惠计算器 | 优惠计算 | 优惠计算演示、步骤展示 |
| /bills | 账单管理 | 账单生成 | 账单列表、费用明细、收款操作 |
| /matching | 拼场广场 | 拼场撮合 | 拼场列表、发布拼场、报名参与 |
| /my-bookings | 我的订场 | 个人中心 | 个人订场、账单查询 |

## 4. 数据模型

### 4.1 实体关系图

```mermaid
erDiagram
    COURT ||--o{ BOOKING : "拥有"
    PERIOD_RULE ||--o{ BOOKING : "生成"
    BOOKING ||--o{ BILL : "生成"
    BOOKING ||--o{ BOOKING_PARTICIPANT : "参与人"
    PROMOTION ||--o{ BILL_PROMOTION : "应用于"
    BILL ||--o{ BILL_PROMOTION : "包含"
    BILL ||--o{ PAYMENT : "包含"
    MATCHING_POST ||--o{ MATCHING_APPLICANT : "报名"
    USER ||--o{ BOOKING_PARTICIPANT : "参与"
    USER ||--o{ MATCHING_POST : "发布"
    USER ||--o{ MATCHING_APPLICANT : "报名"

    COURT {
        string id PK
        string name
        string type
        number price_per_hour
        string status
        string description
    }

    PERIOD_RULE {
        string id PK
        string name
        string cycle_type
        array days_of_week
        string start_time
        string end_time
        array court_ids
        array participant_ids
        number weeks_count
        date start_date
        string status
    }

    BOOKING {
        string id PK
        string court_id FK
        string period_rule_id FK
        date booking_date
        string start_time
        string end_time
        number original_amount
        number final_amount
        string status
        string type
        string created_at
    }

    BOOKING_PARTICIPANT {
        string id PK
        string booking_id FK
        string user_id
        string user_name
    }

    PROMOTION {
        string id PK
        string name
        string type
        number value
        number min_amount
        number priority
        date valid_from
        date valid_to
        boolean is_active
    }

    BILL {
        string id PK
        string booking_id FK
        number original_amount
        number discount_amount
        number final_amount
        string status
        string created_at
    }

    BILL_PROMOTION {
        string id PK
        string bill_id FK
        string promotion_id FK
        number discount_amount
        number step_order
        string calculation_detail
    }

    PAYMENT {
        string id PK
        string bill_id FK
        number amount
        string payment_method
        string status
        string paid_at
    }

    MATCHING_POST {
        string id PK
        string user_id FK
        string court_id FK
        date match_date
        string start_time
        string end_time
        number max_players
        number current_players
        number share_amount
        string status
        string description
    }

    MATCHING_APPLICANT {
        string id PK
        string post_id FK
        string user_id FK
        string status
        string applied_at
    }

    USER {
        string id PK
        string name
        string avatar
        string phone
        string role
    }
```

### 4.2 核心数据结构定义

```typescript
// 球场
interface Court {
  id: string;
  name: string;
  type: 'indoor' | 'outdoor';
  pricePerHour: number;
  status: 'active' | 'maintenance' | 'inactive';
  description?: string;
}

// 周期规则
interface PeriodRule {
  id: string;
  name: string;
  cycleType: 'weekly' | 'biweekly' | 'monthly';
  daysOfWeek: number[]; // 0-6, 周日到周六
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  courtIds: string[];
  participantIds: string[];
  weeksCount: number; // 生成多少周
  startDate: string; // 'YYYY-MM-DD'
  status: 'active' | 'paused' | 'expired';
}

// 订场记录
interface Booking {
  id: string;
  courtId: string;
  periodRuleId?: string;
  bookingDate: string; // 'YYYY-MM-DD'
  startTime: string;
  endTime: string;
  originalAmount: number;
  finalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  type: 'normal' | 'periodic' | 'matching';
  participants: BookingParticipant[];
  createdAt: string;
}

// 优惠类型
type PromotionType = 'discount' | 'full_reduction' | 'coupon' | 'vip_discount';

interface Promotion {
  id: string;
  name: string;
  type: PromotionType;
  value: number; // 折扣：0-1，满减：减免金额，优惠券：抵扣金额
  minAmount: number; // 最低消费金额
  priority: number; // 计算优先级，数字越小越先计算
  validFrom: string;
  validTo: string;
  isActive: boolean;
  description?: string;
}

// 优惠计算结果
interface CalculationStep {
  step: number;
  promotionId: string;
  promotionName: string;
  promotionType: PromotionType;
  beforeAmount: number;
  discountAmount: number;
  afterAmount: number;
  detail: string;
}

interface CalculationResult {
  originalAmount: number;
  totalDiscount: number;
  finalAmount: number;
  steps: CalculationStep[];
  hasNegativeProtection: boolean;
  negativeProtectedAmount?: number;
}

// 账单
interface Bill {
  id: string;
  bookingId: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: 'unpaid' | 'paid' | 'refunded' | 'cancelled';
  promotions: BillPromotion[];
  payments: Payment[];
  createdAt: string;
}

// 拼场
interface MatchingPost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  courtId: string;
  courtName: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  maxPlayers: number;
  currentPlayers: number;
  shareAmount: number;
  status: 'recruiting' | 'full' | 'cancelled' | 'completed';
  description: string;
  applicants: MatchingApplicant[];
  createdAt: string;
}
```

## 5. 优惠计算引擎设计

### 5.1 计算规则
1. **优先级排序**：按`priority`字段升序排列，数字越小越先计算
2. **类型处理**：
   - 折扣券：按比例减免（如0.8表示8折）
   - 满减券：达到最低消费后减免固定金额
   - 固定券：直接抵扣固定金额
   - VIP折扣：会员专享折扣
3. **负值兜底**：所有优惠应用后，若最终金额 < 0，则兜底为0
4. **计算顺序影响**：
   - 先折扣后满减 vs 先满减后折扣 → 结果不同
   - 例如：原价100元，8折 + 满100减20
     - 先折扣：100 × 0.8 = 80，不满100无法用满减 → 最终80
     - 先满减：100 - 20 = 80，再8折 → 最终64
   - 系统支持管理员配置优先级

### 5.2 核心算法伪代码
```typescript
function calculatePromotions(
  originalAmount: number,
  promotions: Promotion[]
): CalculationResult {
  // 1. 按优先级排序
  const sortedPromotions = [...promotions].sort((a, b) => a.priority - b.priority);
  
  // 2. 初始化结果
  let currentAmount = originalAmount;
  const steps: CalculationStep[] = [];
  let totalDiscount = 0;
  
  // 3. 依次应用优惠
  for (let i = 0; i < sortedPromotions.length; i++) {
    const promo = sortedPromotions[i];
    const beforeAmount = currentAmount;
    let discountAmount = 0;
    let detail = '';
    
    // 检查是否满足最低消费
    if (beforeAmount < promo.minAmount) {
      steps.push({
        step: i + 1,
        promotionId: promo.id,
        promotionName: promo.name,
        promotionType: promo.type,
        beforeAmount,
        discountAmount: 0,
        afterAmount: beforeAmount,
        detail: `不满足最低消费${promo.minAmount}元，未生效`
      });
      continue;
    }
    
    // 根据类型计算
    switch (promo.type) {
      case 'discount':
        discountAmount = beforeAmount * (1 - promo.value);
        currentAmount = beforeAmount * promo.value;
        detail = `${promo.value * 10}折优惠，减免${discountAmount.toFixed(2)}元`;
        break;
      case 'full_reduction':
        discountAmount = promo.value;
        currentAmount = beforeAmount - promo.value;
        detail = `满${promo.minAmount}减${promo.value}，减免${discountAmount.toFixed(2)}元`;
        break;
      case 'coupon':
        discountAmount = Math.min(promo.value, beforeAmount);
        currentAmount = beforeAmount - discountAmount;
        detail = `优惠券抵扣${discountAmount.toFixed(2)}元`;
        break;
      case 'vip_discount':
        discountAmount = beforeAmount * (1 - promo.value);
        currentAmount = beforeAmount * promo.value;
        detail = `VIP${promo.value * 10}折，减免${discountAmount.toFixed(2)}元`;
        break;
    }
    
    totalDiscount += discountAmount;
    
    steps.push({
      step: i + 1,
      promotionId: promo.id,
      promotionName: promo.name,
      promotionType: promo.type,
      beforeAmount,
      discountAmount,
      afterAmount: currentAmount,
      detail
    });
  }
  
  // 4. 负值兜底校验
  let hasNegativeProtection = false;
  let negativeProtectedAmount: number | undefined;
  
  if (currentAmount < 0) {
    hasNegativeProtection = true;
    negativeProtectedAmount = currentAmount;
    currentAmount = 0;
  }
  
  return {
    originalAmount,
    totalDiscount,
    finalAmount: currentAmount,
    steps,
    hasNegativeProtection,
    negativeProtectedAmount
  };
}
```

## 6. 周期生成算法

### 6.1 生成规则
1. 根据`cycleType`和`daysOfWeek`计算未来N周的日期
2. 检查目标时段球场是否已被占用
3. 批量生成订场记录，关联`periodRuleId`
4. 生成后可单独编辑某条记录，不影响其他记录

### 6.2 日期生成伪代码
```typescript
function generatePeriodicDates(
  startDate: string,
  daysOfWeek: number[],
  weeksCount: number,
  cycleType: 'weekly' | 'biweekly' | 'monthly'
): string[] {
  const dates: string[] = [];
  const start = new Date(startDate);
  
  for (let week = 0; week < weeksCount; week++) {
    const weekMultiplier = cycleType === 'biweekly' ? week * 2 : week;
    
    for (const dayOfWeek of daysOfWeek) {
      const date = new Date(start);
      const daysToAdd = (dayOfWeek - start.getDay() + 7) % 7 + weekMultiplier * 7;
      date.setDate(start.getDate() + daysToAdd);
      
      if (date >= start) {
        dates.push(format(date, 'yyyy-MM-dd'));
      }
    }
  }
  
  // 处理月度周期
  if (cycleType === 'monthly') {
    // 按月度生成逻辑...
  }
  
  return dates.sort();
}
```

## 7. 目录结构

```
src/
├── assets/              # 静态资源
├── components/          # 公共业务组件
│   ├── ui/             # 基础UI组件（Button, Card, Modal等）
│   ├── layout/         # 布局组件（Sidebar, Header, MobileTab等）
│   └── common/         # 业务通用组件（BookingCard, PromotionTag等）
├── pages/              # 页面组件
│   ├── Dashboard/
│   ├── Courts/
│   ├── Schedule/
│   ├── PeriodRules/
│   ├── Bookings/
│   ├── Promotions/
│   ├── Calculator/
│   ├── Bills/
│   ├── Matching/
│   └── MyBookings/
├── store/              # Zustand状态管理
│   ├── courtStore.ts
│   ├── bookingStore.ts
│   ├── promotionStore.ts
│   ├── billStore.ts
│   ├── matchingStore.ts
│   └── userStore.ts
├── services/           # 业务服务层
│   ├── courtService.ts
│   ├── bookingService.ts
│   ├── periodService.ts
│   ├── promotionService.ts
│   ├── calculationEngine.ts  # 优惠计算核心引擎
│   ├── billService.ts
│   └── matchingService.ts
├── utils/              # 工具函数
│   ├── dateUtils.ts
│   ├── numberUtils.ts
│   ├── validation.ts
│   └── storage.ts
├── mock/               # Mock数据
│   ├── courts.ts
│   ├── bookings.ts
│   ├── promotions.ts
│   ├── rules.ts
│   ├── bills.ts
│   ├── matching.ts
│   └── users.ts
├── types/              # TypeScript类型定义
│   ├── index.ts
│   ├── court.ts
│   ├── booking.ts
│   ├── promotion.ts
│   ├── bill.ts
│   └── matching.ts
├── router/             # 路由配置
│   └── index.tsx
├── App.tsx
└── main.tsx
```
