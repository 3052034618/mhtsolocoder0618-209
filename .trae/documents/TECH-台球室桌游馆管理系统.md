## 1. 架构设计

```mermaid
graph TD
    subgraph "前端展示层 (React + Vite)"
        A1["大屏看板 Dashboard"]
        A2["开台/结台弹窗 Modal"]
        A3["会员管理 Member"]
        A4["预约管理 Reservation"]
        A5["用品租借 Rental"]
        A6["统计报表 Statistics"]
        A7["登录页 Login"]
    end

    subgraph "状态管理层 (Zustand)"
        B1["全局 Store"]
        B2["台位状态模块"]
        B3["计费计算模块"]
        B4["会员数据模块"]
        B5["预约数据模块"]
        B6["租借数据模块"]
        B7["统计数据模块"]
    end

    subgraph "数据持久层 (LocalStorage + Mock)"
        C1["LocalStorage 持久化"]
        C2["初始 Mock 数据"]
        C3["定时任务调度器"]
    end

    subgraph "UI 组件库"
        D1["TailwindCSS 样式系统"]
        D2["Lucide React 图标"]
        D3["Recharts 图表库"]
        D4["自定义组件库"]
    end

    A1 --> B1
    A2 --> B1
    A3 --> B1
    A4 --> B1
    A5 --> B1
    A6 --> B1
    B1 --> B2
    B1 --> B3
    B1 --> B4
    B1 --> B5
    B1 --> B6
    B1 --> B7
    B2 --> C1
    B4 --> C1
    B5 --> C1
    B6 --> C1
    B7 --> C1
    C1 --> C2
    C3 --> B2
    C3 --> B5
    A1 --> D1
    A1 --> D2
    A6 --> D3
```

## 2. 技术描述

- **前端框架**：React 18 + TypeScript，采用函数组件 + Hooks 开发模式
- **构建工具**：Vite 5.x，提供极速冷启动和 HMR 热更新
- **样式方案**：TailwindCSS 3.x，通过 CSS 变量实现主题定制
- **状态管理**：Zustand 4.x，轻量级状态管理，支持 persist 中间件持久化到 LocalStorage
- **路由方案**：React Router DOM 6.x，SPA 单页应用多页面路由
- **图表库**：Recharts 2.x，React 生态友好的 SVG 图表方案
- **图标库**：Lucide React，简洁美观的线性图标
- **数据方案**：前端纯 Mock 数据 + LocalStorage 持久化，无后端依赖，开箱即用
- **时间处理**：date-fns，轻量级日期时间工具库

## 3. 路由定义

| 路由路径 | 页面名称 | 权限 | 说明 |
|----------|----------|------|------|
| `/login` | 登录页 | 公开 | 账号密码登录，角色选择 |
| `/dashboard` | 大屏看板 | 前台/管理员 | 台位状态总览、实时计费展示（默认首页） |
| `/tables` | 台位管理 | 前台/管理员 | 开台、结台、台位详情操作 |
| `/members` | 会员列表 | 管理员 | 会员列表、搜索、充值入口 |
| `/members/:id` | 会员详情 | 管理员 | 会员信息、储值记录、消费历史、积分兑换 |
| `/reservations` | 预约管理 | 前台/管理员 | 预约列表、新建预约、核销/取消 |
| `/rentals` | 用品租借 | 前台/管理员 | 租借管理、物品目录、归还核销 |
| `/statistics` | 统计报表 | 管理员 | 使用率、热力图、收入分析 |

## 4. 核心类型定义

```typescript
// ===== 台位相关 =====
type TableStatus = 'idle' | 'in_use' | 'reserved' | 'maintenance';
type BillingMode = 'hourly' | 'fixed';

interface Table {
  id: string;
  number: string;          // 台位编号：A1, B2 等
  type: 'billiards' | 'boardgame';  // 台球 / 桌游
  name: string;            // 台位名称，如"斯诺克1号桌"
  hourlyRate: number;      // 小时单价（元）
  status: TableStatus;
  currentSession?: Session;
}

interface Session {
  id: string;
  tableId: string;
  startTime: Date;
  billingMode: BillingMode;
  hourlyRate: number;
  fixedAmount?: number;    // 固定场次金额
  memberId?: string;
  rentals: RentalItem[];   // 当前会话租借物品
  status: 'active' | 'completed';
}

// ===== 会员相关 =====
interface Member {
  id: string;
  name: string;
  phone: string;
  level: 'normal' | 'silver' | 'gold' | 'diamond';
  balance: number;         // 储值余额
  points: number;          // 积分
  totalSpent: number;      // 累计消费
  registerDate: Date;
  consumptionHistory: ConsumptionRecord[];
  rechargeHistory: RechargeRecord[];
  pointHistory: PointRecord[];
}

interface ConsumptionRecord {
  id: string;
  date: Date;
  amount: number;
  description: string;
  pointsEarned: number;
}

interface RechargeRecord {
  id: string;
  date: Date;
  amount: number;
  bonus: number;           // 充值赠送
  operator: string;
}

interface PointRecord {
  id: string;
  date: Date;
  change: number;
  reason: string;
}

// ===== 预约相关 =====
type ReservationStatus = 'pending' | 'checked_in' | 'cancelled' | 'expired';

interface Reservation {
  id: string;
  tableId: string;
  customerName: string;
  phone: string;
  startTime: Date;
  endTime: Date;
  status: ReservationStatus;
  createdAt: Date;
}

// ===== 租借相关 =====
interface RentalItem {
  id: string;
  rentalId: string;        // 租借记录ID
  itemId: string;
  itemName: string;
  hourlyFee: number;
  deposit: number;
  startTime: Date;
  returnTime?: Date;
  status: 'rented' | 'returned';
}

interface RentalCatalogItem {
  id: string;
  name: string;
  category: 'cue' | 'board' | 'accessory';
  hourlyFee: number;
  deposit: number;
  stock: number;
  available: number;
}

// ===== 统计相关 =====
interface TableUsageStat {
  tableId: string;
  tableNumber: string;
  usageHours: number;      // 使用时长
  usageRate: number;       // 使用率 %
  revenue: number;
  sessionCount: number;
}

interface TimeSlotHeatmap {
  day: number;             // 0-6 周一到周日
  hour: number;            // 9-23 营业时段
  count: number;           // 开台次数
}

interface RevenueTrendItem {
  date: string;
  revenue: number;
  memberRevenue: number;
  walkInRevenue: number;
}

// ===== 全局状态 =====
interface AppStore {
  // 台位
  tables: Table[];
  sessions: Session[];
  // 会员
  members: Member[];
  // 预约
  reservations: Reservation[];
  // 租借
  rentalCatalog: RentalCatalogItem[];
  rentalItems: RentalItem[];
  // 操作
  openTable: (tableId: string, mode: BillingMode, memberId?: string) => void;
  closeTable: (sessionId: string, payment: PaymentDetail) => number;
  addReservation: (data: Omit<Reservation, 'id' | 'createdAt' | 'status'>) => void;
  checkInReservation: (id: string) => void;
  rechargeMember: (memberId: string, amount: number, bonus: number) => void;
  rentItem: (itemId: string, sessionId: string) => void;
  returnItem: (rentalId: string) => number;
}

interface PaymentDetail {
  method: 'cash' | 'wechat' | 'alipay' | 'balance' | 'points';
  balanceUsed?: number;
  pointsUsed?: number;
  cashAmount?: number;
}
```

## 5. 数据模型 ER 图

```mermaid
erDiagram
    TABLE ||--o{ SESSION : has
    TABLE ||--o{ RESERVATION : has
    SESSION ||--o{ RENTAL_ITEM : contains
    SESSION }o--|| MEMBER : "belongs to (optional)"
    MEMBER ||--o{ CONSUMPTION_RECORD : has
    MEMBER ||--o{ RECHARGE_RECORD : has
    MEMBER ||--o{ POINT_RECORD : has
    RENTAL_CATALOG ||--o{ RENTAL_ITEM : "instance of"

    TABLE {
        string id PK
        string number
        string type
        string name
        decimal hourlyRate
        string status
    }

    SESSION {
        string id PK
        string tableId FK
        datetime startTime
        string billingMode
        decimal hourlyRate
        decimal fixedAmount
        string memberId FK
        string status
    }

    MEMBER {
        string id PK
        string name
        string phone
        string level
        decimal balance
        int points
        decimal totalSpent
        date registerDate
    }

    RESERVATION {
        string id PK
        string tableId FK
        string customerName
        string phone
        datetime startTime
        datetime endTime
        string status
        datetime createdAt
    }

    RENTAL_CATALOG {
        string id PK
        string name
        string category
        decimal hourlyFee
        decimal deposit
        int stock
    }

    RENTAL_ITEM {
        string id PK
        string rentalId
        string itemId FK
        string sessionId FK
        decimal hourlyFee
        decimal deposit
        datetime startTime
        datetime returnTime
        string status
    }

    CONSUMPTION_RECORD {
        string id PK
        string memberId FK
        datetime date
        decimal amount
        string description
        int pointsEarned
    }
```

## 6. 计费计算规则

### 6.1 时长费计算

```
按小时计费:
  - 最小计费单位：15 分钟（不足15分钟按15分钟计）
  - 时长费 = ceil(已用分钟数 / 15) * (小时单价 / 4)
  - 超过 30 分钟才开始计费，前 30 分钟免费缓冲

固定场次计费:
  - 直接取固定场次金额，不按时长计算
  - 超过场次时长额外部分按小时单价 * 1.5 倍计费
```

### 6.2 租借费计算

```
租借费 = 租借件数 * ceil(租借小时数) * 单件小时费
押金 = 租借件数 * 单件押金（结台归还后退还）
```

### 6.3 会员权益

| 会员等级 | 折扣 | 积分倍率 | 充值赠送 |
|----------|------|----------|----------|
| 普通 | 无折扣 | 1 元=1 分 | 充500送30 |
| 银卡 | 9.5 折 | 1 元=1.5 分 | 充1000送100 |
| 金卡 | 9 折 | 1 元=2 分 | 充2000送300 |
| 钻石 | 8.5 折 | 1 元=3 分 | 充5000送1000 |

### 6.4 积分兑换规则

- 1000 积分 = 免费 1 小时台球
- 3000 积分 = 免费场次（3 小时）
- 5000 积分 = 全天包场券
