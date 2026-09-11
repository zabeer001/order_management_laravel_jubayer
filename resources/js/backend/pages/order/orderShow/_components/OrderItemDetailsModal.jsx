import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit3, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateOrderItem } from '../api/orderItemApi';
import { formatItemMoney, formatMoney, formatNumber } from '../_utils/orderShowFormatters';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { calculateItemLineTotal } from '@/shared/numberFormat';

function buildForm(item) {
    return {
        item_code: item?.item_code || '',
        item_name: item?.item_name || '',
        item_type: item?.item_type || '',
        color: item?.color || '',
        description: item?.description || '',
        size_type: item?.size_type || '',
        currency: item?.currency || '',
        hh_code: item?.hh_code || '',
        weight: item?.weight ?? '',
        quantity: String(item?.quantity || 0),
        unit: item?.unit || '',
        unit_price: String(item?.unit_price || 0),
        line_total: item?.line_total ?? '',
        remarks: item?.remarks || '',
        styles: Array.isArray(item?.styles) ? item.styles.map(buildStyleForm) : [],
        _quantityFromStyles: false,
    };
}

function buildStyleForm(style = {}) {
    return {
        style_name: style.style_name || '',
        style_code: style.style_code || '',
        color: style.color || '',
        size: style.size || '',
        quantity: String(style.quantity ?? 0),
        unit_price: String(style.unit_price ?? 0),
        line_total: style.line_total ?? '',
        custom_fields: buildCustomFieldsForm(style.custom_fields),
        remarks: style.remarks || '',
        _quantityFromCustomField: false,
    };
}

function syncQuantityFromCustomFields(style, customFields) {
    const quantityField = customFields.find(({ key }) => key.trim().toLowerCase() === 'quantity');

    if (!quantityField) {
        return {
            ...style,
            custom_fields: customFields,
            _quantityFromCustomField: false,
        };
    }

    const quantityValue = quantityField?.value.trim() ?? '';
    const isValidQuantity = quantityValue !== '' && Number.isFinite(Number(quantityValue)) && Number(quantityValue) >= 0;

    return {
        ...style,
        quantity: isValidQuantity ? quantityValue : '0',
        custom_fields: customFields,
        _quantityFromCustomField: isValidQuantity,
    };
}

function syncItemQuantityFromStyles(form, styles) {
    const syncedStyles = styles.map((style) => syncQuantityFromCustomFields(style, style.custom_fields || []));
    const styleQuantityTotal = syncedStyles.reduce((total, style) => {
        const quantity = Number(style.quantity);
        return Number.isFinite(quantity) && quantity >= 0 ? total + quantity : total;
    }, 0);
    return {
        ...form,
        quantity: String(styleQuantityTotal),
        styles: syncedStyles,
        _quantityFromStyles: true,
    };
}

function buildCustomFieldsForm(customFields = {}) {
    if (!customFields || typeof customFields !== 'object' || Array.isArray(customFields)) {
        return [];
    }

    return Object.entries(customFields).map(([key, value]) => ({
        key,
        value: value === null || value === undefined ? '' : String(value),
    }));
}

function normalizePayload(form, item, order) {
    const quantityFromStyle = (style) => {
        const quantityField = style.custom_fields.find(({ key }) => key.trim().toLowerCase() === 'quantity');
        const quantity = Number(quantityField?.value);

        if (quantityField?.value !== '' && Number.isFinite(quantity) && quantity >= 0) {
            return quantity;
        }

        const directQuantity = Number(style.quantity);
        return Number.isFinite(directQuantity) && directQuantity >= 0 ? directQuantity : 0;
    };
    const quantity = form.styles.length
        ? form.styles.reduce((total, style) => total + quantityFromStyle(style), 0)
        : Number(form.quantity || 0);
    const unitPrice = Number(form.unit_price || 0);

    return {
        ...form,
        order_id: Number(item.order_id || order?.id),
        quantity,
        unit_price: unitPrice,
        line_total: calculateItemLineTotal(quantity, unitPrice),
        weight: form.weight === '' ? null : Number(form.weight),
        styles: form.styles
            .filter((style) => style.style_name.trim())
            .map((style) => {
                const styleQuantity = quantityFromStyle(style);
                const styleUnitPrice = Number(style.unit_price || 0);

                return {
                    style_name: style.style_name,
                    style_code: style.style_code || null,
                    color: style.color || null,
                    size: style.size || null,
                    quantity: styleQuantity,
                    unit_price: styleUnitPrice,
                    line_total: calculateItemLineTotal(styleQuantity, styleUnitPrice),
                    custom_fields: style.custom_fields.reduce((fields, field) => {
                        const key = field.key.trim();

                        if (key) {
                            fields[key] = field.value;
                        }

                        return fields;
                    }, {}),
                    remarks: style.remarks || null,
                };
            }),
    };
}

function DetailStat({ title, value }) {
    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
            <p className="text-xs font-medium uppercase text-base-content/60">{title}</p>
            <p className="mt-1 break-words text-sm font-semibold">{value || '-'}</p>
        </div>
    );
}

function OrderItemDetailsModal({ item, order, currency, onClose }) {
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirmingEdit, setIsConfirmingEdit] = useState(false);
    const [form, setForm] = useState(() => buildForm(item));
    const [error, setError] = useState('');
    const updateMutation = useMutation({
        mutationFn: () => {
            if (!item) {
                throw new Error('Order item is not available.');
            }

            return updateOrderItem(item.id, normalizePayload(form, item, order));
        },
        onSuccess: () => {
            setError('');
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['order-show', Number(order?.id || item.order_id)] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to update order item.'),
    });

    useEffect(() => {
        setForm(buildForm(item));
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setError('');
    }, [item]);

    if (!item) {
        return null;
    }

    const orderNumber = order?.order_number || `Order ${item.order_id}`;
    const itemCurrency = item.currency || currency;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            [name]: value,
            ...(name === 'quantity' ? { _quantityFromStyles: false } : {}),
        }));
    };

    const onStyleFieldChange = (index, event) => {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            styles: current.styles.map((style, styleIndex) => (
                styleIndex === index
                    ? { ...style, [name]: value, ...(name === 'quantity' ? { _quantityFromCustomField: false } : {}) }
                    : style
            )),
        }));
    };

    const addStyle = () => {
        setForm((current) => syncItemQuantityFromStyles(
            current,
            [
                ...current.styles,
                {
                    ...buildStyleForm({ style_name: `Style ${current.styles.length + 1}` }),
                    custom_fields: (current.styles[0]?.custom_fields || []).map((field) => ({ key: field.key, value: '' })),
                },
            ],
        ));
    };

    const removeStyle = (index) => {
        setForm((current) => syncItemQuantityFromStyles(
            current,
            current.styles.filter((_, styleIndex) => styleIndex !== index),
        ));
    };

    const addCustomField = (styleIndex) => {
        setForm((current) => syncItemQuantityFromStyles(
            current,
            current.styles.map((style) => ({
                ...style,
                custom_fields: [...style.custom_fields, { key: '', value: '' }],
            })),
        ));
    };

    const onCustomFieldChange = (styleIndex, fieldIndex, event) => {
        const { name, value } = event.target;

        if (name === 'key') {
            console.log('Custom field key:', value);
        } else if (name === 'value') {
            console.log('Custom field value:', value);
        }

        setForm((current) => syncItemQuantityFromStyles(
            current,
            current.styles.map((style, index) => (
                syncQuantityFromCustomFields(
                    style,
                    style.custom_fields.map((field, currentFieldIndex) => (
                        currentFieldIndex === fieldIndex && (name === 'key' || index === styleIndex)
                            ? { ...field, [name]: value }
                            : field
                    )),
                )
            )),
        ));
    };

    const removeCustomField = (styleIndex, fieldIndex) => {
        setForm((current) => syncItemQuantityFromStyles(
            current,
            current.styles.map((style) => ({
                ...style,
                custom_fields: style.custom_fields.filter((_, currentFieldIndex) => currentFieldIndex !== fieldIndex),
            })),
        ));
    };

    const closeModal = () => {
        if (updateMutation.isPending) {
            return;
        }

        setIsConfirmingEdit(false);
        onClose();
    };

    const confirmEdit = () => {
        setIsConfirmingEdit(false);
        setIsEditing(true);
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    const styleCustomFieldKeys = Array.isArray(item.styles)
        ? Array.from(new Set(item.styles.flatMap((style) => Object.keys(style.custom_fields || {}))))
        : [];
    const itemQuantity = form.styles.length
        ? form.styles.reduce((total, style) => total + Number(style.quantity || 0), 0)
        : Number(form.quantity || 0);
    const itemLineTotal = calculateItemLineTotal(itemQuantity, form.unit_price);

    return (
        <>
            <div className="modal modal-open">
                <div className="modal-box max-w-3xl">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-bold">Order Item Details</h3>
                            <p className="mt-1 text-sm text-base-content/70">{item.item_name || item.description || `Item #${item.id}`}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            {!isEditing ? (
                                <button type="button" className="btn btn-sm btn-outline" onClick={() => setIsConfirmingEdit(true)}>
                                    <Edit3 className="size-3.5" />
                                    Edit
                                </button>
                            ) : null}
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={updateMutation.isPending}>
                                x
                            </button>
                        </div>
                    </div>

                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}

                    {isEditing ? (
                        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Item Code</span>
                                <input type="text" name="item_code" className="input input-bordered w-full" value={form.item_code} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Item Name</span>
                                <input type="text" name="item_name" className="input input-bordered w-full" value={form.item_name} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Item Type</span>
                                <input type="text" name="item_type" className="input input-bordered w-full" value={form.item_type} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Color</span>
                                <input type="text" name="color" className="input input-bordered w-full" value={form.color} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Size</span>
                                <input type="text" name="size_type" className="input input-bordered w-full" value={form.size_type} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">HS Code</span>
                                <input type="text" name="hh_code" className="input input-bordered w-full" value={form.hh_code} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Quantity</span>
                                <input type="number" min="0" step="any" name="quantity" className="input input-bordered w-full" value={form.quantity} onChange={onFieldChange} readOnly={form.styles.length > 0} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Unit</span>
                                <select name="unit" className="select select-bordered w-full" value={form.unit} onChange={onFieldChange}>
                                    {UNIT_OPTIONS.map((option) => (
                                        <option key={option.value || 'empty'} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Unit Price</span>
                                <input type="number" min="0" step="any" name="unit_price" className="input input-bordered w-full" value={form.unit_price} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Item Currency</span>
                                <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                                    <option value="">Use Order Currency</option>
                                    {CURRENCY_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Line Total</span>
                                <input type="number" min="0" step="any" name="line_total" className="input input-bordered w-full bg-base-200" value={itemLineTotal} readOnly />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Weight per Piece (gm)</span>
                                <input type="number" min="0" step="any" name="weight" className="input input-bordered w-full" value={form.weight} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full md:col-span-2">
                                <span className="label-text mb-2">Description</span>
                                <textarea name="description" className="textarea textarea-bordered min-h-20 w-full" value={form.description} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full md:col-span-2">
                                <span className="label-text mb-2">Remarks</span>
                                <textarea name="remarks" className="textarea textarea-bordered min-h-20 w-full" value={form.remarks} onChange={onFieldChange} />
                            </label>
                            <div className="md:col-span-2">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="font-semibold">Variants</h4>
                                    <button type="button" className="btn btn-sm btn-outline" onClick={addStyle}>
                                        <Plus className="size-3.5" />
                                        Add Variant
                                    </button>
                                </div>
                                {form.styles.length ? (
                                    <div className="space-y-3">
                                        {form.styles.map((style, index) => (
                                            <div key={index} className="rounded-lg border border-base-300 bg-base-200 p-3">
                                                <div className="mb-3 flex items-center justify-between gap-2">
                                                    <p className="text-sm font-semibold">Variant #{index + 1}</p>
                                                    <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => removeStyle(index)} aria-label={`Remove variant ${index + 1}`}>
                                                        <Trash2 className="size-3.5" />
                                                    </button>
                                                </div>
                                                <div className="grid gap-3 md:grid-cols-3">
                                                    <div className="md:col-span-3">
                                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                            <p className="text-sm font-medium">Custom Fields</p>
                                                            <button type="button" className="btn btn-xs btn-outline" onClick={() => addCustomField(index)}>
                                                                <Plus className="size-3" />
                                                                Add Field
                                                            </button>
                                                        </div>
                                                        {style.custom_fields.length ? (
                                                            <div className="flex flex-wrap gap-3">
                                                                {style.custom_fields.map((field, fieldIndex) => (
                                                                    <div key={fieldIndex} className="flex w-full flex-col gap-2 md:w-[calc(16.6667%-0.625rem)]">
                                                                        <input
                                                                            type="text"
                                                                            name="key"
                                                                            className="input input-bordered input-sm w-full"
                                                                            value={field.key}
                                                                            onChange={(event) => onCustomFieldChange(index, fieldIndex, event)}
                                                                            maxLength={255}
                                                                            placeholder="Key"
                                                                        />
                                                                        <input
                                                                            type="text"
                                                                            name="value"
                                                                            className="input input-bordered input-sm w-full"
                                                                            value={field.value}
                                                                            onChange={(event) => onCustomFieldChange(index, fieldIndex, event)}
                                                                            maxLength={255}
                                                                            placeholder="Value"
                                                                        />
                                                                        <button type="button" className="btn btn-sm btn-error btn-outline justify-self-end" onClick={() => removeCustomField(index, fieldIndex)} aria-label={`Remove custom field ${fieldIndex + 1}`}>
                                                                            <Trash2 className="size-3.5" />
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="rounded-lg border border-dashed border-base-300 p-3 text-sm text-base-content/60">No custom fields.</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="rounded-lg border border-dashed border-base-300 p-4 text-sm text-base-content/60">No styles added.</p>
                                )}
                            </div>
                            <div className="modal-action md:col-span-2">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)} disabled={updateMutation.isPending}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-success" disabled={updateMutation.isPending}>
                                    {updateMutation.isPending ? 'Saving...' : 'Update Order Item'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="grid gap-3 md:grid-cols-2">
                                <DetailStat title="Item Code" value={item.item_code} />
                                <DetailStat title="Item Name" value={item.item_name} />
                                <DetailStat title="Item Type" value={item.item_type} />
                                <DetailStat title="Color" value={item.color} />
                                <DetailStat title="Size" value={item.size_type} />
                                <DetailStat title="HS Code" value={item.hh_code} />
                                <DetailStat title="Item Currency" value={item.currency} />
                                <DetailStat title="Weight" value={item.weight ? formatNumber(item.weight) : '-'} />
                                <DetailStat title="Quantity" value={formatNumber(item.quantity)} />
                                <DetailStat title="Unit" value={item.unit} />
                                <DetailStat title="Unit Price" value={formatItemMoney(item.unit_price, itemCurrency)} />
                                <DetailStat title="Line Total" value={formatItemMoney(item.line_total, itemCurrency)} />
                                <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                    <p className="text-xs font-medium uppercase text-base-content/60">Description</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{item.description || '-'}</p>
                                </div>
                                <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                    <p className="text-xs font-medium uppercase text-base-content/60">Remarks</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{item.remarks || '-'}</p>
                                </div>
                                <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                    <p className="text-xs font-medium uppercase text-base-content/60">Variants</p>
                                    {Array.isArray(item.styles) && item.styles.length ? (
                                        <div className="mt-3 overflow-x-auto">
                                            <table className="table table-zebra table-sm">
                                                <thead>
                                                    <tr>
                                                        <th>Name</th>
                                                        <th>Code</th>
                                                        <th>Color</th>
                                                        <th>Size</th>
                                                        <th className="text-right">Qty</th>
                                                        <th className="text-right">Unit Price</th>
                                                        <th className="text-right">Line Total</th>
                                                        {styleCustomFieldKeys.map((key) => (
                                                            <th key={key}>{key}</th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {item.styles.map((style) => (
                                                        <tr key={style.id || `${style.style_name}-${style.style_code}`}>
                                                            <td>{style.style_name || '-'}</td>
                                                            <td>{style.style_code || '-'}</td>
                                                            <td>{style.color || '-'}</td>
                                                            <td>{style.size || '-'}</td>
                                                            <td className="text-right">{formatNumber(style.quantity)}</td>
                                                            <td className="text-right">{formatItemMoney(style.unit_price, itemCurrency)}</td>
                                                            <td className="text-right font-semibold">{formatItemMoney(style.line_total, itemCurrency)}</td>
                                                            {styleCustomFieldKeys.map((key) => (
                                                                <td key={key}>{style.custom_fields?.[key] ? String(style.custom_fields[key]) : '-'}</td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <p className="mt-1 text-sm font-semibold">-</p>
                                    )}
                                </div>
                            </div>

                            <div className="modal-action">
                                <button type="button" className="btn btn-ghost" onClick={closeModal}>
                                    Close
                                </button>
                            </div>
                        </>
                    )}
                </div>
                <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close order item details modal" />
            </div>

            {isConfirmingEdit ? (
                <div className="modal modal-open">
                    <div className="modal-box max-w-md">
                        <div className="flex items-start gap-4">
                            <div className="rounded-full bg-warning/15 p-3 text-warning">
                                <AlertTriangle className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold">Edit order item?</h3>
                                <p className="mt-2 text-sm leading-6 text-base-content/70">
                                    You are about to edit an item for <span className="font-semibold text-base-content">{orderNumber}</span>.
                                    Changes will update this order after saving.
                                </p>
                            </div>
                        </div>
                        <div className="modal-action">
                            <button type="button" className="btn btn-ghost" onClick={() => setIsConfirmingEdit(false)}>
                                Cancel
                            </button>
                            <button type="button" className="btn btn-warning" onClick={confirmEdit}>
                                Continue Editing
                            </button>
                        </div>
                    </div>
                    <button type="button" className="modal-backdrop" onClick={() => setIsConfirmingEdit(false)} aria-label="Cancel order item edit confirmation" />
                </div>
            ) : null}
        </>
    );
}

export default OrderItemDetailsModal;
