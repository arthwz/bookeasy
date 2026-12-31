/** @type {import('tailwindcss').Config} */
// Tokens do redesign (Figma "Book Easy — Redesign", coleção de variáveis "Book Easy — unslop").
// Uma escala de neutros quentes, três papéis de texto e uma única cor de destaque.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pagina: '#F7F4EE',     // fundo da página
        cartao: '#FDFBF7',     // cartões e campos
        elevada: '#EFE9DF',    // superfície elevada: selecionado, abas
        tinta: '#1F1B16',      // texto primário e botões escuros
        secundario: '#5E554A', // texto secundário
        suave: '#7B7266',      // texto suave, ícones e meta
        acento: {
          DEFAULT: '#2F5D4A',  // verde-garrafa: ação principal e círculo de caneta
          escuro: '#24493A',
        },
        livre: '#4F6B33',      // horário livre
        positivo: '#16A34A',   // concluído
        linha: {
          DEFAULT: 'rgb(31 27 22 / 0.08)', // linhas finas
          forte: 'rgb(31 27 22 / 0.12)',   // borda de campos e itens selecionados
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        leve: '0 1px 2px rgb(0 0 0 / 0.05)',
        cartao: '0 8px 24px rgb(0 0 0 / 0.06)',
        flutuante: '0 16px 40px rgb(31 61 46 / 0.12)',
      },
      backgroundImage: {
        // Degradê de uma cor só: sálvia que some no creme da página
        salvia: 'linear-gradient(180deg, #BFD6C7 0%, #DCE7DE 45%, #F7F4EE 100%)',
      },
      transitionTimingFunction: {
        suave: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'slide-in': 'slideIn 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        slideIn: {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
