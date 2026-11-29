import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { COLORS, FONTS, RADII, SPACING } from '../../constants/theme';
import AppIcon from './AppIcon';

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  error,
  hint,
  secureTextEntry = false,
  multiline = false,
  rightElement,
  containerStyle,
  inputStyle,
  ...rest
}) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          error && styles.fieldError,
        ]}
      >
        {icon ? (
          <AppIcon
            name={icon}
            size={18}
            color={error ? COLORS.danger : focused ? COLORS.primary : COLORS.muted}
            style={styles.leftIcon}
          />
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.muted}
          secureTextEntry={isPassword && !showPassword}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            inputStyle,
          ]}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            style={styles.eyeBtn}
          >
            <AppIcon
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={COLORS.subtitle}
            />
          </Pressable>
        ) : rightElement ? (
          <View style={styles.rightSlot}>{rightElement}</View>
        ) : null}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hintText}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SPACING.md,
  },
  label: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.text,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 12,
    minHeight: 96,
  },
  fieldFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  fieldError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FFFDFD',
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 10,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    paddingVertical: 0,
  },
  eyeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  rightSlot: {
    marginLeft: 8,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 5,
  },
  hintText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.subtitle,
    marginTop: 5,
  },
});
