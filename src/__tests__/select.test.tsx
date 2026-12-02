// @vitest-environment jsdom
import { useState } from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import { Select } from '../components/ui';

beforeAll(() => {
  // Radix Select relies on Pointer Events APIs that jsdom does not implement.
  Object.defineProperties(Element.prototype, {
    hasPointerCapture: { value: () => false, configurable: true },
    setPointerCapture: { value: () => {}, configurable: true },
    releasePointerCapture: { value: () => {}, configurable: true },
    scrollIntoView: { value: () => {}, configurable: true },
  });
});

function Harness() {
  const [value, setValue] = useState('');
  return (
    <Select
      label="Rôle"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      aria-label="Rôle"
    >
      <option value="">—</option>
      <option value="all">Tous</option>
      <option value="admin">Admin</option>
    </Select>
  );
}

describe('Select', () => {
  it('opens native <option> children as Radix options and selects one', async () => {
    render(<Harness />);
    const trigger = screen.getByRole('combobox', { name: 'Rôle' });
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(trigger);

    const admin = await screen.findByRole('option', { name: 'Admin' });
    expect(screen.getAllByRole('option')).toHaveLength(3);
    fireEvent.click(admin);

    expect(trigger.textContent).toContain('Admin');
  });
});