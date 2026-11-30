type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description?: string;
  /** Botão(ões) abaixo do texto. */
  action?: React.ReactNode;
};

// Estado vazio do protótipo: ícone num quadrado verde-claro, título, texto e ação.
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 pt-16 text-center">
      <div className="grid size-24 place-items-center rounded-3xl bg-verde-claro text-ifma-verde-escuro [&>svg]:size-9">
        {icon}
      </div>
      <h2 className="mt-6 text-2xl font-bold leading-tight">{title}</h2>
      {description && <p className="mt-2 text-tinta-suave">{description}</p>}
      {action && <div className="mt-6 w-full">{action}</div>}
    </div>
  );
}
