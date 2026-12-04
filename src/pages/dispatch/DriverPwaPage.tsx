import React, { useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, CloudOff, MapPin, RefreshCw, Truck, Wifi, WifiOff, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { DispatchRecord, DispatchStatus } from '../../types/erp';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatINR } from '../../utils/formatters';

export const DriverPwaPage: React.FC = () => {
  const {
    state,
    currentUser,
    isDriverOfflineMode,
    setIsDriverOfflineMode,
    markDriverArrived,
    submitDriverPod,
    syncDriverOfflineQueue,
  } = useErp();

  const assignedDeliveries = useMemo(() => {
    if (currentUser?.role === 'DELIVERY_PERSONNEL') {
      return state.dispatches.filter((d) => d.driverId === currentUser.id);
    }
    return state.dispatches;
  }, [state.dispatches, currentUser]);

  const [selectedId, setSelectedId] = useState<string>(assignedDeliveries[0]?.id ?? '');
  const activeStop: DispatchRecord | undefined =
    assignedDeliveries.find((d) => d.id === selectedId) ?? assignedDeliveries[0];

  const [deliveredMap, setDeliveredMap] = useState<Record<string, number>>({});
  const [rejectedMap, setRejectedMap] = useState<Record<string, number>>({});
  const [cashCollected, setCashCollected] = useState<number>(activeStop?.expectedCashAmount ?? 0);
  const [digitalCollected, setDigitalCollected] = useState<number>(0);
  const [cratesReturned, setCratesReturned] = useState<number>(activeStop?.cratesIssued ?? 4);
  const [ackName, setAckName] = useState('Store Receiving Manager');
  const [photoProof, setPhotoProof] = useState('pod_crate_drop_demo.jpg');
  const [failReason, setFailReason] = useState('');
  const [remarks, setRemarks] = useState('Crushed packaging return noted if any.');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  const queuedItems = state.offlineSyncQueue.filter((q) => q.syncState === 'Queued');

  const selectStop = (stop: DispatchRecord) => {
    setSelectedId(stop.id);
    setCashCollected(stop.expectedCashAmount);
    setDigitalCollected(0);
    setCratesReturned(stop.cratesIssued);
    setDeliveredMap({});
    setRejectedMap({});
    setHasSignature(false);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePodSubmit = (targetStatus: DispatchStatus) => {
    if (!activeStop) return;
    if (targetStatus === 'Delivered' && !ackName.trim()) {
      toast.error('Customer acknowledgement name is required.');
      return;
    }
    if (targetStatus === 'Failed Delivery' && !failReason.trim()) {
      toast.error('Please enter a failure reason before marking Failed Delivery.');
      return;
    }

    const sigData = canvasRef.current && hasSignature ? canvasRef.current.toDataURL('image/png') : undefined;
    const deliveredItems = activeStop.items.map((item) => {
      const rej = rejectedMap[item.productId] ?? 0;
      const del = deliveredMap[item.productId] ?? Math.max(0, item.assignedQty - rej);
      return { productId: item.productId, deliveredQty: del, rejectedQty: rej };
    });

    submitDriverPod(activeStop.id, {
      deliveryStatus: targetStatus,
      deliveredItems,
      cashCollected: targetStatus === 'Delivered' ? cashCollected : 0,
      digitalCollected: targetStatus === 'Delivered' ? digitalCollected : 0,
      cratesReturned,
      customerAcknowledgement: ackName,
      signatureDataUrl: sigData,
      photoProofFilename: photoProof,
      failureReason: targetStatus === 'Failed Delivery' ? failReason : undefined,
      remarks,
    });
  };

  return (
    <div className="space-y-5">
      {/* Mobile-First Top Network & Offline Simulation Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900">L3 · Driver Mobile POD &amp; Offline Sync PWA</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Simulated offline queue with local idempotency keys (no production backend or live GPS tracking).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !isDriverOfflineMode;
              setIsDriverOfflineMode(next);
              toast[next ? 'warning' : 'success'](
                next
                  ? 'Simulated Offline Mode ON: POD submissions will queue locally.'
                  : 'Network Restored: Ready to synchronize queued POD updates.'
              );
            }}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors ${
              isDriverOfflineMode
                ? 'bg-amber-50 text-[#B35900] border-amber-300'
                : 'bg-emerald-50 text-[#1A7F37] border-emerald-300'
            }`}
          >
            {isDriverOfflineMode ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
            <span>{isDriverOfflineMode ? 'Offline Mode (Simulated)' : 'Online (Simulated)'}</span>
          </button>

          {queuedItems.length > 0 && (
            <button
              type="button"
              disabled={isDriverOfflineMode}
              onClick={() => syncDriverOfflineQueue()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-xl hover:bg-[#1a5fd0] disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Sync {queuedItems.length} Queued POD(s)</span>
            </button>
          )}
        </div>
      </div>

      {/* Offline Queue Banner */}
      {queuedItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CloudOff className="w-5 h-5 text-[#B35900] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#B35900]">
                {queuedItems.length} Delivery POD(s) Saved Offline — Pending Sync
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                Queued: {queuedItems.map((q) => q.dnNumber).join(', ')}. Toggle Online and tap Sync to update ERP ledgers.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Responsive Split: Stop List + Touch-First Active Stop Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-500 px-1">Assigned Route Stops ({assignedDeliveries.length})</h2>
          {assignedDeliveries.map((stop) => {
            const cust = state.customers.find((c) => c.id === stop.customerId);
            const isQueued = queuedItems.some((q) => q.dispatchId === stop.id);
            const isSelected = activeStop?.id === stop.id;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => selectStop(stop)}
                className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                  isSelected ? 'bg-white border-[#1F6FEB] ring-2 ring-[#1F6FEB]/15' : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    Stop #{stop.sequenceNo} · {stop.dnNumber}
                  </span>
                  <StatusBadge status={isQueued ? 'Pending Sync (Offline)' : stop.deliveryStatus} />
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1.5">{cust?.name}</p>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{cust?.shippingAddress}</span>
                </p>
                <p className="text-xs text-slate-600 mt-2 tabular-nums">
                  Collect: <strong>{formatINR(stop.expectedCashAmount)}</strong> · Crates: <strong>{stop.cratesIssued}</strong>
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8">
          {!activeStop ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              No assigned stops found for this driver profile.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
              {(() => {
                const cust = state.customers.find((c) => c.id === activeStop.customerId);
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#1F6FEB]">
                        {activeStop.dnNumber} · Order {activeStop.orderNumber} · {activeStop.vehicleNumber}
                      </p>
                      <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">{cust?.name}</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {cust?.shippingAddress} · Contact: {cust?.phone}
                      </p>
                    </div>
                    {activeStop.deliveryStatus !== 'Delivered' && (
                      <button
                        type="button"
                        onClick={() => markDriverArrived(activeStop.id)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-xl hover:bg-slate-200 shrink-0"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Mark Arrived</span>
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Delivered vs Rejected Line Items */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2">Line Item Drop-Off Verification</h3>
                <div className="space-y-2.5">
                  {activeStop.items.map((item) => {
                    const prd = state.products.find((p) => p.id === item.productId);
                    const rej = rejectedMap[item.productId] ?? 0;
                    const del = deliveredMap[item.productId] ?? Math.max(0, item.assignedQty - rej);
                    return (
                      <div key={item.productId} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{prd?.name}</p>
                          <span className="font-mono text-xs text-slate-500">Batch: {item.batchNumber}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 text-xs">
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Assigned</label>
                            <div className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg font-bold tabular-nums">
                              {item.assignedQty}
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-700 font-medium mb-1">Delivered</label>
                            <input
                              type="number"
                              min={0}
                              max={item.assignedQty}
                              value={del}
                              onChange={(e) =>
                                setDeliveredMap({ ...deliveredMap, [item.productId]: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-bold tabular-nums text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#CF222E] font-medium mb-1">Damaged/Ret</label>
                            <input
                              type="number"
                              min={0}
                              max={item.assignedQty}
                              value={rej}
                              onChange={(e) => {
                                const rVal = Number(e.target.value);
                                setRejectedMap({ ...rejectedMap, [item.productId]: rVal });
                                setDeliveredMap({
                                  ...deliveredMap,
                                  [item.productId]: Math.max(0, item.assignedQty - rVal),
                                });
                              }}
                              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-bold tabular-nums text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cash, Digital & Crate Return */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cash Collected (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={cashCollected}
                    onChange={(e) => setCashCollected(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm font-bold border border-slate-300 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">UPI / Digital (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={digitalCollected}
                    onChange={(e) => setDigitalCollected(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm font-bold border border-slate-300 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Crates Returned (Issued: {activeStop.cratesIssued})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cratesReturned}
                    onChange={(e) => setCratesReturned(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm font-bold border border-slate-300 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              {/* Customer Signature & Simulated Photo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700">Customer Signature Pad</label>
                    <button
                      type="button"
                      onClick={() => {
                        const ctx = canvasRef.current?.getContext('2d');
                        if (ctx && canvasRef.current) {
                          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                          setHasSignature(false);
                        }
                      }}
                      className="text-[11px] text-[#1F6FEB] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={320}
                    height={110}
                    onPointerDown={(e) => {
                      const ctx = canvasRef.current?.getContext('2d');
                      if (!ctx) return;
                      const pos = getPointerPos(e);
                      ctx.beginPath();
                      ctx.moveTo(pos.x, pos.y);
                      setIsDrawing(true);
                      setHasSignature(true);
                    }}
                    onPointerMove={(e) => {
                      if (!isDrawing) return;
                      const ctx = canvasRef.current?.getContext('2d');
                      if (!ctx) return;
                      const pos = getPointerPos(e);
                      ctx.lineWidth = 2;
                      ctx.strokeStyle = '#0F172A';
                      ctx.lineTo(pos.x, pos.y);
                      ctx.stroke();
                    }}
                    onPointerUp={() => setIsDrawing(false)}
                    onPointerLeave={() => setIsDrawing(false)}
                    className="w-full h-[110px] bg-slate-50 border border-dashed border-slate-300 rounded-xl touch-none cursor-crosshair"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Receiver Name / Acknowledgement *</label>
                    <input
                      type="text"
                      value={ackName}
                      onChange={(e) => setAckName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Delivery / Damage Photo (Simulated Upload)</label>
                    <label className="min-h-[44px] flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-xl bg-slate-50 cursor-pointer text-xs text-slate-700 hover:bg-slate-100">
                      <Camera className="w-4 h-4 text-[#1F6FEB]" />
                      <span className="truncate">{photoProof}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setPhotoProof(file.name);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Delivery / Damage Remarks</label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g., Crushed Packaging on 2 units"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Failed Delivery Reason (if failed)</label>
                  <input
                    type="text"
                    value={failReason}
                    onChange={(e) => setFailReason(e.target.value)}
                    placeholder="e.g., Outlet shutter closed"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handlePodSubmit('Delivered')}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1A7F37] rounded-xl hover:bg-emerald-800"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isDriverOfflineMode ? 'Save POD Offline (Queue)' : 'Complete Delivery & Submit POD'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePodSubmit('Failed Delivery')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#CF222E] bg-red-50 border border-red-200 rounded-xl hover:bg-red-100"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Report Failed</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
