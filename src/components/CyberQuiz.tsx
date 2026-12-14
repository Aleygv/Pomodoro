import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { CyberBackground } from '@/components/cyber/CyberBackground';
import { successFeedback, tapFeedback, warningFeedback } from '@/lib/feedback';
import { CYBER_QUIZ, correctCount, isQuizComplete } from '@/lib/quizQuestions';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { THEME_IDS, palettes } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type CyberQuizProps = {
  onClose: () => void;
};

/**
 * Easter egg: a short Cyberpunk 2077 quiz. Passing it unlocks the Cyberpunk
 * theme; failing just lets the user retry, so nothing is lost.
 */
export function CyberQuiz({ onClose }: CyberQuizProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update } = useSettings();
  const { showToast } = useToast();

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const allAnswered = CYBER_QUIZ.every((question) => answers[question.id] !== undefined);
  const solved = checked && isQuizComplete(answers);
  const score = correctCount(answers);

  const submit = () => {
    setChecked(true);
    if (isQuizComplete(answers)) {
      successFeedback(settings.hapticsEnabled);
      // Switch straight to the first theme this quiz unlocks.
      const reward = THEME_IDS.map((id) => palettes[id]).find((palette) => palette.hidden);
      void update({
        cyberThemeUnlocked: true,
        themeId: reward?.id ?? settings.themeId,
      });
      showToast(`Тема ${reward?.label ?? 'Cyberpunk 2077'} разблокирована`);
      onClose();
      return;
    }
    warningFeedback(settings.hapticsEnabled);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <CyberBackground />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрыть викторину"
          onPress={onClose}
          hitSlop={8}
          style={styles.closeButton}>
          <Ionicons name="close" size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Кибер-викторина</Text>
        <View style={styles.closeButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Пять вопросов по лору Night City. Все ответы должны быть верными — тогда откроется тема
          оформления.
        </Text>

        {CYBER_QUIZ.map((question, index) => {
          const chosen = answers[question.id];
          const isRight = checked && chosen === question.answer;
          const isWrong = checked && chosen !== undefined && chosen !== question.answer;

          return (
            <View key={question.id} style={styles.questionBlock}>
              <Text style={styles.questionText}>
                {index + 1}. {question.question}
              </Text>

              <View style={styles.options}>
                {question.options.map((option, optionIndex) => {
                  const isSelected = chosen === optionIndex;
                  const showCorrect = checked && optionIndex === question.answer;

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={option}
                      disabled={solved}
                      onPress={() => {
                        tapFeedback(settings.hapticsEnabled);
                        setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
                      }}
                      style={({ pressed }) => [
                        styles.option,
                        isSelected && styles.optionSelected,
                        showCorrect && styles.optionCorrect,
                        isWrong && isSelected && styles.optionWrong,
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          isSelected && styles.optionTextSelected,
                          showCorrect && styles.optionTextCorrect,
                        ]}>
                        {option}
                      </Text>
                      {showCorrect ? (
                        <Ionicons name="checkmark" size={16} color={theme.success} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {isRight || isWrong ? (
                <Text style={[styles.feedback, isRight ? styles.feedbackOk : styles.feedbackBad]}>
                  {isRight ? 'Верно' : 'Неверно — попробуйте ещё раз'}
                </Text>
              ) : null}
            </View>
          );
        })}

        {checked && !solved ? (
          <View style={styles.scoreCard}>
            <Text style={styles.scoreText}>
              Правильных ответов: {score} из {CYBER_QUIZ.length}
            </Text>
            <Text style={styles.scoreHint}>
              Нужно ответить верно на все вопросы. Можно попробовать снова.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={checked ? 'Проверить снова' : 'Проверить ответы'}
          variant="primary"
          onPress={submit}
          disabled={!allAnswered}
          hapticsEnabled={settings.hapticsEnabled}
        />
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      ...typography.sectionTitle,
      color: colors.textPrimary,
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxxl,
      gap: spacing.xl,
    },
    intro: {
      ...typography.body,
      color: colors.textSecondary,
    },
    questionBlock: {
      gap: spacing.md,
    },
    questionText: {
      ...typography.bodyStrong,
      color: colors.textPrimary,
      fontSize: 16,
      lineHeight: 23,
    },
    options: {
      gap: spacing.sm,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      minHeight: 48,
      paddingHorizontal: spacing.lg,
      borderRadius: colors.buttonRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      backgroundColor: colors.surface,
    },
    optionSelected: {
      borderColor: colors.accentSecondary,
      backgroundColor: withAlpha(colors.accentSecondary, 0.12),
    },
    optionCorrect: {
      borderColor: colors.success,
      backgroundColor: withAlpha(colors.success, 0.14),
    },
    optionWrong: {
      borderColor: colors.danger,
      backgroundColor: withAlpha(colors.danger, 0.12),
    },
    pressed: {
      opacity: 0.75,
    },
    optionText: {
      ...typography.body,
      color: colors.textSecondary,
      flex: 1,
    },
    optionTextSelected: {
      color: colors.textPrimary,
    },
    optionTextCorrect: {
      color: colors.textPrimary,
      fontWeight: '600',
    },
    feedback: {
      ...typography.caption,
    },
    feedbackOk: {
      color: colors.success,
    },
    feedbackBad: {
      color: colors.danger,
    },
    scoreCard: {
      gap: spacing.xs,
      padding: spacing.lg,
      borderRadius: colors.cardRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
      backgroundColor: colors.surfaceSunken,
    },
    scoreText: {
      ...typography.bodyStrong,
      color: colors.textPrimary,
    },
    scoreHint: {
      ...typography.caption,
      color: colors.textSecondary,
    },
    footer: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
    },
  });
