import React from 'react';
import { Plus } from 'lucide-react';

export const blankInvoiceItem = () => ({ id:crypto.randomUUID(), name:'', amount:'', category:'Other', invoice:'' });

export default function InvoiceItems({ items, setItems, categoryOptions, updateItem }) {
  return <div className="invoice-items full">
    <div className="invoice-items-heading">
      <h3>Additional items</h3>
      <button className="button" type="button" onClick={() => setItems((current) => [
        ...current, blankInvoiceItem(),
      ])}><Plus size={16}/>Add item</button>
    </div>
    {items.slice(1).map(({ id, name, amount, category, invoice }, index) =>
      <fieldset className="invoice-item" key={id}>
        <legend>Item {index + 2}</legend>
        <label>Item name<input value={name} required pattern=".*\S.*" maxLength={100} placeholder="Item name" onChange={(event) => updateItem(id, 'name', event.target.value)}/></label>
        <label>Amount<input type="number" value={amount} required min="0.01" step="0.01" placeholder="0.00" onChange={(event) => updateItem(id, 'amount', event.target.value)}/></label>
        <label>Category<select value={category} onChange={(event) => updateItem(id, 'category', event.target.value)}>{categoryOptions}</select></label>
        <label>Invoice ID<input value={invoice} maxLength={80} placeholder="Optional" onChange={(event) => updateItem(id, 'invoice', event.target.value)}/></label>
        <button className="text-button" type="button" onClick={() => setItems((current) => current.filter((item) => item.id !== id))}>Remove<span className="sr-only"> item {index + 2}</span></button>
      </fieldset>
    )}
  </div>;
}
