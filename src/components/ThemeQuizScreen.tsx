import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CyberBackground } from '@/components/cyber/CyberBackground';
import { Button } from '@/components/ui/Button';
import { getQuizQuestions } from '@/db/repositories/quizQuestions';
import { successFeedback, tapFeedback, warningFeedback } from '@/lib/feedback';
import {
  correctCount,
  isQuizComplete,
  requiredCorrect,
  type QuizQuestion,
  type ThemeQuiz,
} from '@/lib/quizzes';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { palettes } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type ThemeQuizScreenProps = {
  quiz: ThemeQuiz;
  onClose: () => void;
};

/**
 * Easter-egg quiz, shown one question at a time.
 *
 * Paging (rather than a long scroll of radio groups) is what makes a
 * hundred-question quiz usable: the screen shows one decision, the progress bar
 * tells you how far along you are, and you can go back to change an answer.
 *
 * Questions are read from the database first so an imported backup can replace
 * them without rebuilding the app; the bundled defaults are the fallback.
 */
export function ThemeQuizScreen({ quiz: bundledQuiz, onClose }: ThemeQuizScreenProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update } = useSettings();
  const { showToast } = useToast();

  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    void getQuizQuestions(bundledQuiz.themeId)
      .then((stored) => {
        if (active) {
          setQuestions(stored ?? bundledQuiz.questions);
        }
      })
      .catch(() => {
        if (active) {
          setQuestions(bundledQuiz.questions);
        }
      });
    return () => {
      active = false;
    };
  }, [bundledQuiz]);

  const quiz = useMemo<ThemeQuiz>(
    () => (questions ? { ...bundledQuiz, questions } : bundledQuiz),
    [bundledQuiz, questions]
  );

  const total = quiz.questions.length;
  const question = quiz.questions[Math.min(index, total - 1)];
  const chosen = answers[question.id];
  const needed = requiredCorrect(quiz);

  const score = useMemo(() => correctCount(quiz, answers), [quiz, answers]);
  const passed = submitted && isQuizComplete(quiz, answers);

  const wrongQuestions = useMemo(
    () => quiz.questions.filter((item) => answers[item.id] !== item.answer),
    [quiz, answers]
  );

  const answeredCount = quiz.questions.filter((item) => answers[item.id] !== undefined).length;
  const isLast = index === total - 1;

  const submit = () => {
    setSubmitted(true);
    if (isQuizComplete(quiz, answers)) {
      successFeedback(settings.hapticsEnabled);
      const unlocked = settings.unlockedThemeIds.includes(quiz.themeId)
        ? settings.unlockedThemeIds
        : [...settings.unlockedThemeIds, quiz.themeId];
      void update({ unlockedThemeIds: unlocked, themeId: quiz.themeId });
      showToast(`Тема ${palettes[quiz.themeId].label} разблокирована`);
      onClose();
      return;
    }
    warningFeedback(settings.hapticsEnabled);
  };

  const restart = () => {
    setAnswers({});
    setIndex(0);
    setSubmitted(false);
  };

  if (submitted && !passed) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <CyberBackground />
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Закрыть викторину"
            onPress={onClose}
            hitSlop={8}
            style={styles.iconButton}>
            <Ionicons name="close" size={22} color={theme.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>{quiz.title}</Text>
          <View style={styles.iconButton} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreValue}>
              {score} / {total}
            </Text>
            <Text style={styles.scoreLabel}>
              нужно {needed} верных, чтобы пройти
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            Разбор ошибок ({wrongQuestions.length})
          </Text>

          {wrongQuestions.map((item) => (
            <View key={item.id} style={styles.wrongBlock}>
              <Text style={styles.wrongQuestion}>{item.question}</Text>
              <View style={styles.answerRow}>
                <Ionicons name="checkmark-circle" size={15} color={theme.success} />
                <Text style={styles.wrongCorrect}>{item.options[item.answer]}</Text>
              </View>
              {answers[item.id] !== undefined ? (
                <View style={styles.answerRow}>
                  <Ionicons name="close-circle" size={15} color={theme.danger} />
                  <Text style={styles.wrongGiven}>{item.options[answers[item.id]]}</Text>
                </View>
              ) : (
                <Text style={styles.wrongGiven}>без ответа</Text>
              )}
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label="Пройти заново"
            variant="primary"
            onPress={restart}
            hapticsEnabled={settings.hapticsEnabled}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <CyberBackground />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрыть викторину"
          onPress={onClose}
          hitSlop={8}
          style={styles.iconButton}>
          <Ionicons name="close" size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{quiz.title}</Text>
        <View style={styles.iconButton} />
      </View>

      <View style={styles.progressWrap}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${((index + 1) / total) * 100}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {index + 1} / {total}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        key={question.id}>
        {index === 0 ? <Text style={styles.intro}>{quiz.intro}</Text> : null}

        <Text style={styles.questionText}>{question.question}</Text>

        <View style={styles.options}>
          {question.options.map((option, optionIndex) => {
            const isSelected = chosen === optionIndex;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={option}
                onPress={() => {
                  tapFeedback(settings.hapticsEnabled);
                  setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
                }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {option}
                </Text>
                {isSelected ? (
                  <Ionicons name="checkmark" size={16} color={theme.accent} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Предыдущий вопрос"
            accessibilityState={{ disabled: index === 0 }}
            disabled={index === 0}
            onPress={() => setIndex((current) => Math.max(0, current - 1))}
            style={({ pressed }) => [
              styles.navButton,
              index === 0 && styles.navDisabled,
              pressed && styles.pressed,
            ]}>
            <Ionicons name="chevron-back" size={18} color={theme.textSecondary} />
            <Text style={styles.navLabel}>Назад</Text>
          </Pressable>

          <Text style={styles.answeredText}>
            отвечено {answeredCount} из {total}
          </Text>
        </View>

        {isLast ? (
          <Button
            label="Проверить ответы"
            variant="primary"
            onPress={submit}
            disabled={answeredCount < total}
            hapticsEnabled={settings.hapticsEnabled}
          />
        ) : (
          <Button
            label="Далее"
            variant="primary"
            onPress={() => setIndex((current) => Math.min(total - 1, current + 1))}
            disabled={chosen === undefined}
            hapticsEnabled={settings.hapticsEnabled}
          />
        )}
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
    iconButton: {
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
    progressWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
    progressTrack: {
      flex: 1,
      height: 3,
      borderRadius: colors.hud ? 0 : 2,
      backgroundColor: colors.surfaceElevated,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: colors.hud ? 0 : 2,
    },
    progressText: {
      ...typography.caption,
      color: colors.textTertiary,
      fontVariant: ['tabular-nums'],
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.xxxl,
      gap: spacing.lg,
    },
    intro: {
      ...typography.body,
      color: colors.textSecondary,
    },
    questionText: {
      ...typography.bodyStrong,
      color: colors.textPrimary,
      fontSize: 17,
      lineHeight: 24,
    },
    options: {
      gap: spacing.sm,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      minHeight: 52,
      paddingHorizontal: spacing.lg,
      borderRadius: colors.buttonRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      backgroundColor: colors.surface,
    },
    optionSelected: {
      borderColor: colors.accent,
      backgroundColor: withAlpha(colors.accent, 0.12),
    },
    optionText: {
      ...typography.body,
      color: colors.textSecondary,
      flex: 1,
    },
    optionTextSelected: {
      color: colors.textPrimary,
    },
    pressed: {
      opacity: 0.75,
    },
    footer: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
      gap: spacing.md,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    navButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingVertical: spacing.xs,
      paddingRight: spacing.sm,
    },
    navDisabled: {
      opacity: 0.35,
    },
    navLabel: {
      ...typography.caption,
      color: colors.textSecondary,
    },
    answeredText: {
      ...typography.caption,
      color: colors.textTertiary,
      fontVariant: ['tabular-nums'],
    },
    scoreCard: {
      alignItems: 'center',
      gap: spacing.xs,
      padding: spacing.xl,
      borderRadius: colors.cardRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
      backgroundColor: colors.surfaceSunken,
    },
    scoreValue: {
      fontSize: 34,
      fontWeight: '300',
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    scoreLabel: {
      ...typography.caption,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    sectionTitle: {
      ...typography.label,
      color: colors.textTertiary,
      marginTop: spacing.sm,
    },
    wrongBlock: {
      gap: spacing.xs,
      padding: spacing.lg,
      borderRadius: colors.cardRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
      backgroundColor: colors.surface,
    },
    wrongQuestion: {
      ...typography.body,
      color: colors.textPrimary,
      lineHeight: 21,
    },
    answerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    wrongCorrect: {
      ...typography.caption,
      color: colors.success,
      flex: 1,
    },
    wrongGiven: {
      ...typography.caption,
      color: colors.danger,
      flex: 1,
      paddingLeft: 23,
    },
  });
