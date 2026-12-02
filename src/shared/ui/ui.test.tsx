import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button } from './Button';
import { TextField } from './Field';
import { Pagination } from './Pagination';
import { SegmentedControl } from './SegmentedControl';

describe('Button', () => {
  it('в состоянии загрузки недоступна и помечена aria-busy', () => {
    render(<Button loading>Сохранить</Button>);
    const button = screen.getByRole('button', { name: 'Сохранить' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});

describe('TextField', () => {
  it('связывает ошибку с полем и помечает его невалидным', () => {
    render(<TextField label="Вес" unit="кг" error="Укажите вес" />);
    const input = screen.getByLabelText('Вес');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Укажите вес');
  });

  it('показывает пометку для необязательного поля', () => {
    render(<TextField label="Грудь" optional />);
    expect(screen.getByText('необязательно')).toBeInTheDocument();
  });
});

describe('SegmentedControl', () => {
  function Demo() {
    const [value, setValue] = useState<'a' | 'b' | 'c'>('a');
    return (
      <SegmentedControl
        label="Период"
        value={value}
        onChange={setValue}
        options={[
          { value: 'a', label: 'Месяц' },
          { value: 'b', label: 'Год' },
          { value: 'c', label: 'Свой' },
        ]}
      />
    );
  }

  it('переключается стрелками и держит фокус на выбранном', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Месяц' }));
    await user.keyboard('{ArrowRight}');
    const year = screen.getByRole('radio', { name: 'Год' });
    expect(year).toBeChecked();
    expect(year).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Свой' })).toBeChecked();
  });
});

describe('Pagination', () => {
  it('не показывается, если страница одна', () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onChange={() => {}} label="Страницы" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('отмечает текущую страницу и блокирует «назад» на первой', async () => {
    const onChange = jest.fn();
    render(<Pagination page={1} totalPages={3} onChange={onChange} label="Страницы" />);
    expect(screen.getByRole('button', { name: 'Страница 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Предыдущая страница' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Следующая страница' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});
