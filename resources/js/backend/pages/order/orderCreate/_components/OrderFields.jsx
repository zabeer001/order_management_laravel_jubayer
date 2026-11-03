import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { normalizeUnitValue, UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { fetchItems } from '@/backend/pages/items/api/itemApi';
import { calculateItemLineTotal, formatQuantity as formatGlobalQuantity } from '@/shared/numberFormat';

const STATUS_OPTIONS = [
    { value: 'draft', label: 'Draft' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
];

const DELIVERY_STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending' },
    { value: 'partial', label: 'Partial' },
    { value: 'delivered', label: 'Delivered' },
];

const LOCKED_FIELD_CLASSES = 'cursor-not-allowed bg-base-300/60 text-base-content/60';

function emptyItem() {
    return {
        item_code: '',
        item_name: '',
        item_type: '',
        color: '',
        description: '',
        size_type: '',
        currency: '',
        hh_code: '',
        weight: '',
        quantity: '0',
        unit: '',
        unit_price: '0',
        line_total: '',
        remarks: '',
        styles: [],
        _quantityFromStyles: false,
        _selectedFromMaster: false,
    };
}

function formatItemMeta(item) {
    return [
        item.item_name,
        item.size ? `Size: ${item.size}` : '',
        item.color ? `Color: ${item.color}` : '',
        item.unit_measurement ? `Unit: ${item.unit_measurement}` : '',
        item.price !== null && item.price !== undefined ? `Price: ${item.price}` : '',
    ].filter(Boolean).join(' | ');
}

function itemToOrderItemFields(item) {
    return {
        item_code: item.item_code || '',
        item_name: item.item_name || '',
        item_type: item.item_type || '',
        color: item.color || '',
        size_type: item.size || '',
        currency: item.currency || '',
        hh_code: item.hh_code || '',
        weight: item.weight === null || item.weight === undefined ? '' : String(item.weight),
        unit: normalizeUnitValue(item.unit_measurement),
        unit_price: item.price === null || item.price === undefined ? '0' : String(item.price),
        description: [
            item.item_type ? `Type: ${item.item_type}` : '',
            item.color ? `Color: ${item.color}` : '',
            item.hh_code ? `HS Code: ${item.hh_code}` : '',
        ].filter(Boolean).join(' | '),
        _selectedFromMaster: true,
    };
}

function OrderItemCodeField({ item, itemIndex, orderCurrency, updateItem, updateItemFields }) {
    const [search, setSearch] = useState(item.item_code || '');
    const [debouncedSearch, setDebouncedSearch] = useState(search);
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        setSearch(item.item_code || '');
    }, [item.item_code]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 250);

        return () => window.clearTimeout(timeoutId);
    }, [search]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const itemsQuery = useQuery({
        queryKey: ['items', 'order-create-item-code', itemIndex, orderCurrency, debouncedSearch],
        queryFn: () => fetchItems({ search: debouncedSearch, currency: orderCurrency, perPage: 8 }),
        enabled: debouncedSearch.length > 0 && (isOpen || !item.unit),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const matchedItems = itemsQuery.data?.data?.data || [];

    useEffect(() => {
        if (item.unit || !debouncedSearch) return;

        const exactMatch = matchedItems.find((matchedItem) => (
            String(matchedItem.item_code || '').trim().toLowerCase()
                === String(item.item_code || '').trim().toLowerCase()
        ));
        const fetchedUnit = normalizeUnitValue(exactMatch?.unit_measurement);

        if (fetchedUnit) {
            updateItem(itemIndex, 'unit', fetchedUnit);
        }
    }, [debouncedSearch, item.item_code, item.unit, itemIndex, matchedItems, updateItem]);

    const selectItem = (matchedItem) => {
        updateItemFields(itemIndex, itemToOrderItemFields(matchedItem));
        setSearch(matchedItem.item_code || '');
        setIsOpen(false);
    };

    return (
        <div ref={wrapperRef} className="form-control relative">
            <span className="label-text mb-2">Item Code</span>
            <input
                type="text"
                className="input input-bordered w-full"
                value={search}
                onFocus={() => setIsOpen(true)}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setIsOpen(true);
                    updateItemFields(itemIndex, {
                        item_code: event.target.value,
                        unit: '',
                        _selectedFromMaster: false,
                    });
                }}
                placeholder="Type item code"
            />
            {isOpen && debouncedSearch ? (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-lg border border-base-300 bg-base-100 shadow-xl">
                    {itemsQuery.isFetching ? (
                        <div className="px-3 py-2 text-sm text-base-content/60">Searching...</div>
                    ) : matchedItems.length ? (
                        matchedItems.map((matchedItem) => (
                            <button
                                key={matchedItem.id}
                                type="button"
                                className="block w-full px-3 py-2 text-left hover:bg-base-200"
                                onClick={() => selectItem(matchedItem)}
                            >
                                <span className="block text-sm font-semibold">{matchedItem.item_code || 'No code'}</span>
                                <span className="block text-xs text-base-content/70">{formatItemMeta(matchedItem)}</span>
                            </button>
                        ))
                    ) : (
                        <div className="px-3 py-2 text-sm text-base-content/60">No matching item found.</div>
                    )}
                </div>
            ) : null}
        </div>
    );
}

function OrderItemNameField({ item, itemIndex, orderCurrency, updateItemFields }) {
    const [search, setSearch] = useState(item.item_name || '');
    const [debouncedSearch, setDebouncedSearch] = useState(search);
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        setSearch(item.item_name || '');
    }, [item.item_name]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 250);

        return () => window.clearTimeout(timeoutId);
    }, [search]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const itemsQuery = useQuery({
        queryKey: ['items', 'order-create-item-name', itemIndex, orderCurrency, debouncedSearch],
        queryFn: () => fetchItems({ search: debouncedSearch, currency: orderCurrency, perPage: 8 }),
        enabled: debouncedSearch.length > 0 && isOpen,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const matchedItems = itemsQuery.data?.data?.data || [];

    const selectItem = (matchedItem) => {
        updateItemFields(itemIndex, itemToOrderItemFields(matchedItem));
        setSearch(matchedItem.item_name || '');
        setIsOpen(false);
    };

    return (
        <div ref={wrapperRef} className="form-control relative">
            <span className="label-text mb-2">Item Name</span>
            <input
                type="text"
                className="input input-bordered w-full"
                value={search}
                onFocus={() => setIsOpen(true)}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setIsOpen(true);
                    updateItemFields(itemIndex, {
                        item_name: event.target.value,
                        _selectedFromMaster: false,
                    });
                }}
                placeholder="Type item name"
            />
            {isOpen && debouncedSearch ? (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-lg border border-base-300 bg-base-100 shadow-xl">
                    {itemsQuery.isFetching ? (
                        <div className="px-3 py-2 text-sm text-base-content/60">Searching...</div>
                    ) : matchedItems.length ? (
                        matchedItems.map((matchedItem) => (
                            <button
                                key={matchedItem.id}
                                type="button"
                                className="block w-full px-3 py-2 text-left hover:bg-base-200"
                                onClick={() => selectItem(matchedItem)}
                            >
                                <span className="block text-sm font-semibold">{matchedItem.item_name || 'No name'}</span>
                                <span className="block text-xs text-base-content/70">
                                    {[matchedItem.item_code, formatItemMeta(matchedItem)].filter(Boolean).join(' | ')}
                                </span>
                            </button>
                        ))
                    ) : (
                        <div className="px-3 py-2 text-sm text-base-content/60">No matching item found.</div>
                    )}
                </div>
            ) : null}
        </div>
    );
}

function emptyStyle(styleNumber = 1) {
    return {
        style_name: `Style ${styleNumber}`,
        style_code: '',
        color: '',
        size: '',
        quantity: '0',
        unit_price: '0',
        line_total: '',
        custom_fields: [],
        remarks: '',
        _quantityFromCustomField: false,
    };
}

function syncQuantityFromCustomFields(style, customFields) {
    const quantityField = customFields.find(({ key }) => key.trim().toLowerCase() === 'quantity');
    const quantityValue = quantityField?.value.trim() ?? '';
    const isValidQuantity = quantityValue !== '' && Number.isFinite(Number(quantityValue)) && Number(quantityValue) >= 0;

    return {
        ...style,
        quantity: isValidQuantity ? quantityValue : '0',
        line_total: formatGlobalQuantity(
            calculateItemLineTotal(isValidQuantity ? quantityValue : 0, style.unit_price),
            { useGrouping: false },
        ),
        custom_fields: customFields,
        _quantityFromCustomField: isValidQuantity,
    };
}

function syncItemQuantityFromStyles(item, styles) {
    const syncedStyles = styles.map((style) => syncQuantityFromCustomFields(style, style.custom_fields || []));
    const styleQuantityTotal = syncedStyles.reduce((total, style) => {
        const quantity = Number(style.quantity);
        return Number.isFinite(quantity) && quantity >= 0 ? total + quantity : total;
    }, 0);
    return {
        ...item,
        quantity: String(styleQuantityTotal),
        line_total: formatGlobalQuantity(
            calculateItemLineTotal(styleQuantityTotal, item.unit_price),
            { useGrouping: false },
        ),
        styles: syncedStyles,
        _quantityFromStyles: true,
    };
}

function formatQuantity(value) {
    return formatGlobalQuantity(value);
}

function OrderFields({ form, itemCurrency, onChange, onGenerateOrderNumber }) {
    const items = Array.isArray(form.items) ? form.items : [];

    const updateItems = (nextItems) => {
        const orderedQuantity = nextItems.reduce((orderTotal, item) => (
            orderTotal + (item.styles || []).reduce((itemTotal, style) => {
                const quantity = Number(style.quantity);
                return Number.isFinite(quantity) && quantity >= 0 ? itemTotal + quantity : itemTotal;
            }, 0)
        ), 0);

        onChange({ target: { name: 'items', value: nextItems } });
        onChange({ target: { name: 'ordered_qty', value: String(orderedQuantity) } });
    };

    const updateItem = (itemIndex, name, value) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? {
                    ...item,
                    [name]: value,
                    ...(['quantity', 'unit_price'].includes(name) ? {
                        line_total: formatGlobalQuantity(
                            calculateItemLineTotal(
                                name === 'quantity' ? value : item.quantity,
                                name === 'unit_price' ? value : item.unit_price,
                            ),
                            { useGrouping: false },
                        ),
                    } : {}),
                    ...(name === 'quantity' ? { _quantityFromStyles: false } : {}),
                }
                : item
        )));
    };

    const updateItemFields = (itemIndex, fields) => {
        updateItems(items.map((item, index) => (
            index === itemIndex ? { ...item, ...fields } : item
        )));
    };

    const addStyle = (itemIndex) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(
                    item,
                    [
                        ...(item.styles || []),
                        {
                            ...emptyStyle((item.styles || []).length + 1),
                            custom_fields: ((item.styles || [])[0]?.custom_fields || []).map((field) => ({ key: field.key, value: '' })),
                        },
                    ],
                )
                : item
        )));
    };

    const updateStyle = (itemIndex, styleIndex, name, value) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(
                    item,
                    (item.styles || []).map((style, currentStyleIndex) => (
                        currentStyleIndex === styleIndex
                            ? {
                                ...style,
                                [name]: value,
                                ...(['quantity', 'unit_price'].includes(name) ? {
                                    line_total: formatGlobalQuantity(
                                        calculateItemLineTotal(
                                            name === 'quantity' ? value : style.quantity,
                                            name === 'unit_price' ? value : style.unit_price,
                                        ),
                                        { useGrouping: false },
                                    ),
                                } : {}),
                                ...(name === 'quantity' ? { _quantityFromCustomField: false } : {}),
                            }
                            : style
                    )),
                )
                : item
        )));
    };

    const addCustomField = (itemIndex, styleIndex) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(
                    item,
                    (item.styles || []).map((style) => (
                        {
                            ...style,
                            custom_fields: [...(style.custom_fields || []), { key: '', value: '' }],
                        }
                    )),
                )
                : item
        )));
    };

    const updateCustomField = (itemIndex, styleIndex, fieldIndex, name, value) => {
        if (name === 'key') {
            console.log('Custom field key:', value);
        } else if (name === 'value') {
            console.log('Custom field value:', value);
        }

        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(
                    item,
                    (item.styles || []).map((style, currentStyleIndex) => (
                        syncQuantityFromCustomFields(
                            style,
                            (style.custom_fields || []).map((field, currentFieldIndex) => (
                                currentFieldIndex === fieldIndex && (name === 'key' || currentStyleIndex === styleIndex)
                                    ? { ...field, [name]: value }
                                    : field
                            )),
                        )
                    )),
                )
                : item
        )));
    };

    const removeCustomField = (itemIndex, fieldIndex) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(
                    item,
                    (item.styles || []).map((style) => ({
                        ...style,
                        custom_fields: (style.custom_fields || []).filter((_, index) => index !== fieldIndex),
                    })),
                )
                : item
        )));
    };

    const removeStyle = (itemIndex, styleIndex) => {
        updateItems(items.map((item, index) => (
            index === itemIndex
                ? syncItemQuantityFromStyles(item, (item.styles || []).filter((_, index) => index !== styleIndex))
                : item
        )));
    };

    return (
        <div className="grid gap-4 md:grid-cols-3">
            <div className="form-control">
                <span className="label-text mb-2">Order Number</span>
                <div className="join w-full">
                    <input
                        type="text"
                        name="order_number"
                        className="input input-bordered join-item min-w-0 flex-1"
                        value={form.order_number}
                        onChange={onChange}
                       
                    />
                    <button
                        type="button"
                        className="btn btn-outline join-item"
                        onClick={onGenerateOrderNumber}
                    >
                        Auto Generate
                    </button>
                </div>
            </div>
            <label className="form-control">
                <span className="label-text mb-2">Order Date</span>
                <input type="date" name="order_date" className="input input-bordered w-full" value={form.order_date} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Delivery Date</span>
                <input type="date" name="delivery_date" className="input input-bordered w-full" value={form.delivery_date} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">PO Number</span>
                <input type="text" name="po_number" className="input input-bordered w-full" value={form.po_number} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Work Order</span>
                <input type="text" name="work_order_number" className="input input-bordered w-full" value={form.work_order_number} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Reference</span>
                <input type="text" name="reference_number" className="input input-bordered w-full" value={form.reference_number} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">File Reference</span>
                <input type="text" name="file_reference" className="input input-bordered w-full" value={form.file_reference} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Status</span>
                <select name="status" className="select select-bordered w-full" value={form.status} onChange={onChange}>
                    {STATUS_OPTIONS.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Delivery Status</span>
                <select name="delivery_status" className="select select-bordered w-full" value={form.delivery_status} onChange={onChange}>
                    {DELIVERY_STATUS_OPTIONS.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">PP Qty</span>
                <input type="number" min="0" step="any" name="pp_qty" className="input input-bordered w-full" value={form.pp_qty} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Ordered Qty</span>
                <input
                    type="number"
                    min="0"
                    step="any"
                    name="ordered_qty"
                    className={`input input-bordered w-full ${LOCKED_FIELD_CLASSES}`}
                    value={form.ordered_qty}
                    readOnly
                />
                <span className="mt-1 text-xs text-base-content/60">Calculated from variant quantities</span>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Yarn Qty</span>
                <input type="number" min="0" step="any" name="yarn_qty" className="input input-bordered w-full" value={form.yarn_qty} onChange={onChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Material Amount</span>
                <input type="number" min="0" step="any" name="material_amount" className="input input-bordered w-full" value={form.material_amount} onChange={onChange} />
            </label>
            <label className="form-control md:col-span-3">
                <span className="label-text mb-2">Remarks</span>
                <textarea name="remarks" className="textarea textarea-bordered min-h-24 w-full" value={form.remarks} onChange={onChange} />
            </label>
            <div className="md:col-span-3">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold">Order Items</h3>
                    {!items.length ? (
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => updateItems([emptyItem()])}>
                            <Plus className="size-3.5" />
                            Add Item
                        </button>
                    ) : null}
                </div>
                {items.length ? (
                    <div className="space-y-4">
                        {items.map((item, itemIndex) => (
                            <div key={itemIndex} className="rounded-lg border border-base-300 bg-base-200 p-4">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <p className="font-semibold">Item #{itemIndex + 1}</p>
                                        {item._selectedFromMaster ? <span className="badge badge-info badge-sm">Item Master</span> : null}
                                    </div>
                                    <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => updateItems(items.filter((_, index) => index !== itemIndex))} aria-label={`Remove item ${itemIndex + 1}`}>
                                        <Trash2 className="size-3.5" />
                                    </button>
                                </div>
                                <div className="grid gap-3 md:grid-cols-3">
                                    <OrderItemCodeField
                                        item={item}
                                        itemIndex={itemIndex}
                                        orderCurrency={itemCurrency || form.currency || 'BDT'}
                                        updateItem={updateItem}
                                        updateItemFields={updateItemFields}
                                    />
                                    <OrderItemNameField
                                        item={item}
                                        itemIndex={itemIndex}
                                        orderCurrency={itemCurrency || form.currency || 'BDT'}
                                        updateItemFields={updateItemFields}
                                    />
                                    <label className="form-control">
                                        <span className="label-text mb-2">Size</span>
                                        <input type="text" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.size_type} onChange={(event) => updateItem(itemIndex, 'size_type', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Item Type</span>
                                        <input type="text" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.item_type} onChange={(event) => updateItem(itemIndex, 'item_type', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Color</span>
                                        <input type="text" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.color} onChange={(event) => updateItem(itemIndex, 'color', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">HS Code</span>
                                        <input type="text" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.hh_code} onChange={(event) => updateItem(itemIndex, 'hh_code', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Quantity</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            className={`input input-bordered w-full ${LOCKED_FIELD_CLASSES}`}
                                            value={item.quantity}
                                            readOnly
                                        />
                                        <span className="mt-1 text-xs text-base-content/60">Calculated from variant quantities</span>
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Unit</span>
                                        <select className={`select select-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.unit} onChange={(event) => updateItem(itemIndex, 'unit', event.target.value)} disabled={item._selectedFromMaster}>
                                            {UNIT_OPTIONS.map((option) => (
                                                <option key={option.value || 'empty'} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Unit Price ({item.currency || form.currency || 'BDT'})</span>
                                        <input type="number" min="0" step="any" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.unit_price} onChange={(event) => updateItem(itemIndex, 'unit_price', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Item Currency</span>
                                        <select className={`select select-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.currency} onChange={(event) => updateItem(itemIndex, 'currency', event.target.value)} disabled={item._selectedFromMaster}>
                                            <option value="">Use Order Currency</option>
                                            {CURRENCY_OPTIONS.map((option) => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Total Amount ({item.currency || form.currency || 'BDT'})</span>
                                        <input type="number" min="0" step="any" className={`input input-bordered w-full ${LOCKED_FIELD_CLASSES}`} value={item.line_total} readOnly />
                                    </label>
                                    <label className="form-control">
                                        <span className="label-text mb-2">Weight per Piece (gm)</span>
                                        <input type="number" min="0" step="any" className={`input input-bordered w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.weight} onChange={(event) => updateItem(itemIndex, 'weight', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control md:col-span-3">
                                        <span className="label-text mb-2">Description</span>
                                        <textarea className={`textarea textarea-bordered min-h-20 w-full ${item._selectedFromMaster ? LOCKED_FIELD_CLASSES : ''}`} value={item.description} onChange={(event) => updateItem(itemIndex, 'description', event.target.value)} readOnly={item._selectedFromMaster} />
                                    </label>
                                    <label className="form-control md:col-span-3">
                                        <span className="label-text mb-2">Remarks</span>
                                        <input type="text" className="input input-bordered w-full" value={item.remarks} onChange={(event) => updateItem(itemIndex, 'remarks', event.target.value)} />
                                    </label>
                                </div>
                                <div className="mt-4">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-sm font-semibold">Variants</h4>
                                        <button type="button" className="btn btn-xs btn-outline" onClick={() => addStyle(itemIndex)}>
                                            <Plus className="size-3" />
                                            Add Variant
                                        </button>
                                    </div>
                                    {(item.styles || []).length ? (
                                        <div className="space-y-3">
                                            {(item.styles || []).map((style, styleIndex) => (
                                                <div key={styleIndex} className="rounded-lg border border-base-300 bg-base-100 p-3">
                                                    <div className="mb-3 flex items-center justify-between gap-2">
                                                        <p className="text-sm font-semibold">Variant #{styleIndex + 1}</p>
                                                        <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => removeStyle(itemIndex, styleIndex)} aria-label={`Remove variant ${styleIndex + 1}`}>
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    </div>
                                                    <div className="grid gap-3 md:grid-cols-3">
                                                        <div className="md:col-span-3">
                                                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                                <p className="text-sm font-medium">Custom Fields</p>
                                                                <button type="button" className="btn btn-xs btn-outline" onClick={() => addCustomField(itemIndex, styleIndex)}>
                                                                    <Plus className="size-3" />
                                                                    Add Field
                                                                </button>
                                                            </div>
                                                            {(style.custom_fields || []).length ? (
                                                                <div className="flex flex-wrap gap-3">
                                                                    {(style.custom_fields || []).map((field, fieldIndex) => (
                                                                        <div key={fieldIndex} className="flex w-full flex-col gap-2 md:w-[calc(16.6667%-0.625rem)]">
                                                                            <input type="text" className="input input-bordered input-sm w-full" value={field.key} onChange={(event) => updateCustomField(itemIndex, styleIndex, fieldIndex, 'key', event.target.value)} maxLength={255} placeholder="Key" />
                                                                            <input type="text" className="input input-bordered input-sm w-full" value={field.value} onChange={(event) => updateCustomField(itemIndex, styleIndex, fieldIndex, 'value', event.target.value)} maxLength={255} placeholder="Value" />
                                                                            <button type="button" className="btn btn-sm btn-error btn-outline self-end" onClick={() => removeCustomField(itemIndex, fieldIndex)} aria-label={`Remove custom field ${fieldIndex + 1}`}>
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
                                            <div className="flex items-center justify-end gap-3 rounded-lg border border-base-300 bg-base-300/40 px-4 py-3">
                                                <span className="text-sm font-semibold">Total Variant Quantity</span>
                                                <span className="text-base font-bold">
                                                    {formatQuantity(item.quantity)} {item.unit || ''}
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="rounded-lg border border-dashed border-base-300 p-3 text-sm text-base-content/60">No styles added.</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="rounded-lg border border-dashed border-base-300 p-4 text-sm text-base-content/60">No order items added.</p>
                )}
            </div>
        </div>
    );
}

export default OrderFields;
