import { LayoutGrid } from 'lucide-react';

export default function Tables() {
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <LayoutGrid className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">台位管理</h2>
            <p className="text-sm text-gray-500">开台、结台、台位详情操作</p>
          </div>
        </div>
        <div className="text-center py-16 text-gray-400">
          <LayoutGrid className="w-16 h-16 mx-auto mb-4 opacity-40" />
          <p className="text-lg">台位管理页面开发中...</p>
          <p className="text-sm mt-2">即将展示所有台位状态及操作功能</p>
        </div>
      </div>
    </div>
  );
}
