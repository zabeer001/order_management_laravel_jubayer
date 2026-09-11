import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';

function RawMaterialItemsFields({ items, materials, addItem, removeItem, updateItem }) {
    return (
        <div className="md:col-span-3">
            <div className="mb-3 flex items-center justify-between">
                <h4 className="font-bold">Items</h4>
                <button type="button" className="btn btn-sm btn-outline" onClick={addItem}><Plus className="size-4" /> Add Item</button>
            </div>
            <div className="space-y-3">
                {items.map((item, index) => (
                    <div key={index} className="grid gap-3 rounded-lg border border-base-300 p-3 md:grid-cols-5">
                        <label className="form-control md:col-span-2">
                            <span className="label-text mb-1">Raw Material</span>
                            <select className="select select-bordered w-full" value={item.raw_material_id} onChange={(event) => updateItem(index, 'raw_material_id', event.target.value)} required>
                                <option value="">Select material</option>
                                {materials.map((material) => <option key={material.id} value={material.id}>{material.name}</option>)}
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">Received Quantity</span>
                            <input type="number" min="0" step="any" className="input input-bordered w-full" value={item.received_quantity} onChange={(event) => updateItem(index, 'received_quantity', event.target.value)} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">Unit</span>
                            <select className="select select-bordered w-full" value={item.unit} onChange={(event) => updateItem(index, 'unit', event.target.value)}>
                                {UNIT_OPTIONS.map((option) => (
                                    <option key={option.value || 'empty'} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">Quantity</span>
                            <input type="number" min="0" step="any" className="input input-bordered w-full" value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} />
                        </label>
                        <label className="form-control md:col-span-3">
                            <span className="label-text mb-1">Description</span>
                            <input type="text" className="input input-bordered w-full" value={item.description} onChange={(event) => updateItem(index, 'description', event.target.value)} />
                        </label>
                        <label className="form-control md:col-span-2">
                            <span className="label-text mb-1">Remarks</span>
                            <input type="text" className="input input-bordered w-full" value={item.remarks} onChange={(event) => updateItem(index, 'remarks', event.target.value)} />
                        </label>
                        <div className="flex items-end">
                            <button type="button" className="btn btn-error btn-outline w-full" onClick={() => removeItem(index)} disabled={items.length === 1}><Trash2 className="size-4" /></button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default RawMaterialItemsFields;
