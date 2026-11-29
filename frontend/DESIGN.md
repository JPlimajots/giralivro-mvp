# GiraLivro — Design System v2 (Paper Cut + Bento Grid + Soft UI)

## 1. Direção Estética
- **Estilo:** Paper Cut + Bento Grid + Soft UI — inspirado em folhas de papel em camadas suaves sobre uma mesa clara.
- **Princípio Anti-AI Slop:** Zero gradientes roxos, zero glassmorphism fake, zero bolinhas verdes de "online agora" / "comunidade ativa", zero estrelinhas de IA (`auto_awesome`), zero emojis estruturais no lugar de ícones vetoriais.
- **Protagonista:** As capas reais dos livros e a clareza das informações de economia circular (Troca, Venda com economia Amazon, Doação).

## 2. Paleta de Cores (AA/AAA sobre Papel Quente)
| Token | Hex | Uso |
| :--- | :--- | :--- |
| `background` (Canvas) | `#F4F3EE` | Fundo papel quente suave (destaca cards e capas) |
| `surface` | `#FFFFFF` | Cards primários em camada de papel |
| `surfaceMuted` | `#EDEBE4` | Superfícies rebaixadas, chips secundários, placeholders de capa |
| `surfaceTintBlue` | `#EEF4FC` | Cards de destaque informativo / contexto |
| `surfaceTintGreen` | `#EDF7F0` | Card de Impacto Sustentável / Economia Amazon |
| `surfaceTintAmber` | `#FEF6E4` | Badges de Venda / Destaque de conservação |
| `primary` | `#1652B8` | Ação principal, FAB `+`, aba ativa, links |
| `primaryLight` | `#E8F0FC` | Fundo de ícones/badges primários |
| `secondary` | `#1B7A3D` | Economia circular, Troca, sucesso, economia R$ |
| `secondaryLight` | `#E6F4EA` | Fundo de badges de Troca / Sucesso |
| `accent` | `#9A6300` | Texto acessível para badges de Venda/Gamificação |
| `accentLight` | `#FEF3D6` | Fundo suave de Venda/Destaque |
| `donation` | `#0F766E` | Doação (verde-água editorial distinto de Troca) |
| `donationLight` | `#E6F6F4` | Fundo suave de Doação |
| `text` | `#16161A` | Títulos e texto principal |
| `subtitle` | `#5A5D66` | Metadados, autores, rótulos secundários |
| `muted` | `#848791` | Placeholders, timestamps |
| `border` | `#E4E2DA` | Bordas sutis de papel (`1px`) |
| `danger` | `#C62828` | Exclusão, alertas, badge de desconto `% OFF` |
| `dangerLight` | `#FDECEC` | Fundo de alerta / botão sair |

## 3. Tipografia
- **Display & Títulos:** `Nunito` (`Nunito_700Bold`, `Nunito_800ExtraBold`, `Nunito_600SemiBold`) — acolhedora e comunitária.
- **Interface & Dados:** `Inter` (`Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`) — alta legibilidade em formulários e preços (`fontVariant: ['tabular-nums']`).

## 4. Paper Cut & Bento Grid (Formas e Camadas)
- **Raios:** `sm: 10`, `md: 16`, `lg: 22`, `xl: 28`, `pill: 999`.
- **Sombras Paper Cut:** Sombras quentes e difusas (`shadowColor: '#1E1D1A'`), combinadas com borda de `1px` (`#E4E2DA`) para nitidez tanto em iOS/Android quanto na Web.
- **Header da Home:** Cartão full-width limpo (localização em pill + saudação `"Olá, [Nome]!"`) — sem bloco KPI paralelo ao lado da saudação.
- **Bottom Tab Bar Flutuante:** Barra em formato pílula flutuante (`borderRadius: 28`) com 5 slots (`Início`, `Mensagens` com badge, FAB central squircle azul `+` com `borderRadius: 18`, `Desejos`, `Perfil`), compartilhada em todas as 4 telas raiz.

## 5. Ícones e Acessibilidade
- **Biblioteca unificada:** `AppIcon` baseado em `@expo/vector-icons` (`Ionicons` / `Feather`) — 100% nativo em iOS, Android (Expo Go) e Web.
- **Alvos de toque:** Mínimo `44x44` em todos os botões e ícones clicáveis (`hitSlop` quando visualmente compacto).
- **Safe Area:** Todas as telas e modais respeitam `react-native-safe-area-context`.
