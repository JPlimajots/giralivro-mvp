import React from 'react';
import { Ionicons, Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/theme';

/**
 * Wrapper centralizado de ícones vetoriais (100% compatível com iOS, Android Expo Go e Web).
 * Usa Ionicons por padrão (traços arredondados e cheios/outline consistentes) com suporte a Feather.
 */
export default function AppIcon({
  name,
  family = 'ionicons',
  size = 20,
  color = COLORS.text,
  style,
}) {
  if (family === 'feather') {
    return <Feather name={name} size={size} color={color} style={style} />;
  }
  return <Ionicons name={name} size={size} color={color} style={style} />;
}
