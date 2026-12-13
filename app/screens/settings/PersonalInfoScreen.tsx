import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, ActivityIndicator, Alert } from 'react-native';
import { IconUser, IconCheck } from '../../components/Icons';
import { useSession, authService } from '../../services/auth';
import { SettingsHeader } from '../../components/settings/SettingsHeader';
import { colors, fonts } from '../../theme/tokens';

const InputField: React.FC<{
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    editable?: boolean;
}> = ({ label, value, onChangeText, placeholder, editable = true }) => (
    <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{label}</Text>
        <View style={styles.inputWrapper}>
            <TextInput
                style={[styles.input, !editable && styles.inputDisabled]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={colors.line}
                editable={editable}
            />
        </View>
    </View>
);

const PersonalInfoScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { data: session } = useSession();
    const user = session?.user;

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);

    React.useEffect(() => {
        if (user) {
            setName(user.name || '');
            setEmail(user.email || '');
            setPhone(user.phone || '');
        }
    }, [user]);

    const handleUpdate = async () => {
        setLoading(true);
        const { data, error } = await authService.updateUser({ name, phone });
        setLoading(false);

        if (error) {
            Alert.alert('Error', error.message);
        } else {
            Alert.alert('Success', 'Profile updated successfully');
        }
    };

    return (
        <View style={styles.container}>
            <SettingsHeader
                title="Personal Info"
                onBack={onBack}
                right={(
                    <>
                        <TouchableOpacity
                            style={styles.saveHeaderButton}
                            onPress={handleUpdate}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color={colors.accent} />
                            ) : (
                                <Text style={styles.saveHeaderText}>Save</Text>
                            )}
                        </TouchableOpacity>
                    </>
                )}
            />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Avatar Section */}
                <View style={styles.avatarSection}>
                    <View style={styles.avatarWrapper}>
                        <View style={styles.avatarContainer}>
                            <Text style={styles.avatarText}>{name.charAt(0) || 'U'}</Text>
                        </View>
                    </View>
                    <Text style={styles.avatarLabel}>Profile Photo</Text>
                </View>

                {/* Form Section */}
                <View style={styles.section}>
                    <InputField
                        label="Full Name"
                        value={name}
                        onChangeText={setName}
                        placeholder="John Doe"
                    />
                    <InputField
                        label="Email Address"
                        value={email}
                        onChangeText={setEmail}
                        placeholder="john@example.com"
                        editable={false}
                    />
                    <InputField
                        label="Phone Number"
                        value={phone}
                        onChangeText={setPhone}
                        placeholder="+1 234 567 8900"
                    />
                </View>

                <View style={styles.infoNote}>
                    <Text style={styles.infoNoteText}>
                        Email address cannot be changed. Contact support if you need to update it.
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.mainSaveButton}
                    onPress={handleUpdate}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={colors.onPaper} />
                    ) : (
                        <Text style={styles.mainSaveButtonText}>Update Profile</Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    saveHeaderButton: {
        paddingHorizontal: 12,
    },
    saveHeaderText: {
        color: colors.accent,
        fontSize: 16,
        fontWeight: '700',
    },
    content: {
        padding: 24,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: 40,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: 12,
    },
    avatarContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.line,
    },
    avatarText: {
        fontSize: 40,
        fontWeight: '800',
        color: colors.accent,
    },
    avatarLabel: {
        fontSize: 14,
        color: colors.accent,
        fontWeight: '600',
    },
    section: {
        gap: 20,
        marginBottom: 32,
    },
    inputContainer: {
        gap: 8,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.faint,
        marginLeft: 4,
    },
    inputWrapper: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.lineSoft,
    },
    input: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: colors.text,
    },
    inputDisabled: {
        color: colors.disabled,
    },
    infoNote: {
        paddingHorizontal: 8,
        marginBottom: 40,
    },
    infoNoteText: {
        fontSize: 12,
        color: colors.disabled,
        lineHeight: 18,
        textAlign: 'center',
    },
    mainSaveButton: {
        backgroundColor: colors.paper,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    mainSaveButtonText: {
        color: colors.onPaper,
        fontSize: 16,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
});

export default PersonalInfoScreen;
