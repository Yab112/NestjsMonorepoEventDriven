import { Injectable } from '@nestjs/common';
import { Telegraf } from 'telegraf';
import { Context } from 'telegraf/typings/context';
import { UserService } from '../../apps/account/user/user.service';
import { AuthService } from '../../apps/account/auth/auth.service';
import { AUTH_PROVIDER, User } from '@prisma/client';

@Injectable()
export class TelegramService {
    private bot: Telegraf<Context>;
    private welcomeText = `✨ *Welcome to Delala Bot* ✨\n\n` +
        `Hello\\, and thank you for joining us\\! This bot is here to assist you with various services\\. ` +
        `To get started\\, please verify your account by clicking *Verify User* below\\. Once verified\\, you’ll have access to\\:\n` +
        `\\- 🔍 *Account Verification\\:* Securely confirm your identity to start using our services\\.\n` +
        `\\- 🔑 *Password Reset\\:* Easily reset your password if needed\\.\n` +
        `\\- ❓ *Help & Support\\:* Get answers to questions and learn how to use the bot\\.\n\n` +
        `Type /help for assistance at any point\\.\n\n` +
        `Let’s get started by verifying your account\\. 🎉`;
    private helpMessage =
        `🤖 *Delala Bot Help* 🤖\n\n` +
        `Here are some commands and actions you can use to make the most of this bot:\n\n` +
        `✅ *Verify User* \\- Begin the verification process to confirm your account\\. Just click on the 'Verify User' button\\.\n\n` +
        // `🔑 *Reset Password* \\- Reset your password quickly and securely\\. To do this\\, press the 'Reset Password' button\\.\n\n` +
        `❓ *Help & Support* \\- Need assistance? Just type /help or select the 'Help' button\\.\n\n` +
        `📱 *Share Phone Number* \\- In some cases, I may ask you to share your phone number to complete verification\\. This ensures a more secure experience\\.\n\n` +
        `Simply type a command\\. I’m here to assist you with all your needs\\!`;

    private mainKeyboard = [
        [{ text: '✅ Verify User', callback_data: 'verify_user' }],
        // [{ text: '🔑 Reset Password', callback_data: 'reset_password' }],
        [{ text: '❓ Help', callback_data: 'help' }]
    ];

    constructor(
        private userService: UserService,
        private authService: AuthService
    ) {
        this.bot = new Telegraf(process.env.BOT_TOKEN);
        this.initializeBot();
    }

    private initializeBot() {
        this.bot.start((ctx) => this.showVerifyButton(ctx));
        this.bot.help((ctx) => ctx.replyWithMarkdownV2(this.helpMessage));
        this.bot.on('contact', (ctx) => this.processContact(ctx));
        this.bot.on('message', (ctx) => this.processMessage(ctx));
        this.bot.launch();
    }

    private async showVerifyButton(ctx: Context) {
        const userId = ctx.from.id.toString();
        const user = await this.userService.findOneByTelegramUserId(userId);
        if (user) {
            this.sendWelcomeMessage(ctx);
        } else {
            this.promptVerification(ctx);
        }
    }

    private sendWelcomeMessage(ctx: Context) {
        const keyboard = {
            reply_markup: {
                keyboard: this.mainKeyboard,
                resize_keyboard: true
            }
        };
        ctx.replyWithMarkdownV2("✨ Welcome to Delala Bot ✨", keyboard);
    }

    private promptVerification(ctx: Context) {
        const verifyButton = {
            reply_markup: {
                inline_keyboard: [[{ text: '✅ Verify User', callback_data: 'verify_user' }]]
            }
        };
        ctx.replyWithMarkdownV2(this.welcomeText, verifyButton);
    }

    private async processContact(ctx: any) {
        const contact = ctx.message.contact;
        const phoneNumber = contact.phone_number;
        const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim();
        const userId = contact.user_id.toString();

        let user = await this.userService.findOneByTelegramUserId(userId);
        if (!user) {
            user = (await this.registerUser(userId, fullName, phoneNumber))?.user;
        }
        await this.handleVerifyUser(ctx, { user });
    }

    private async processMessage(ctx: Context) {
        if ('text' in ctx.message) {
            const text = ctx.message.text;
            switch (text) {
                case '✅ Verify User':
                    await this.handleVerifyUser(ctx, { userId: ctx.from.id.toString() });
                    break;
                case '🔑 Reset Password':
                    this.resetPassword(ctx);
                    break;
                case '❓ Help':
                    ctx.replyWithMarkdownV2(this.helpMessage);
                    break;
                default:
                    ctx.reply('Invalid action. Please select an option from the menu.');
                    break;
            }
        }
    }

    private async handleVerifyUser(ctx: Context, { user, userId }: { user?: User | null; userId?: string }) {
        const userToVerify = user || (userId && await this.userService.findOneByTelegramUserId(userId));
        if (userToVerify) {
            const link = await this.createVerificationLink(userToVerify);
            ctx.replyWithMarkdownV2(
                `You have been verified\\! Click the link to continue: [verify link](${link})`,
                { reply_markup: { keyboard: this.mainKeyboard, resize_keyboard: true } }
            );
        } else {
            this.requestPhoneNumber(ctx);
        }
    }

    private async createVerificationLink(user: User): Promise<string> {
        const { val } = await this.authService.sendCodeAndUpdateHash(user.id);
        return `https://delala.vercel.app/verify?token=${val}&userId=${user.telegramUserId}`
            .replace(/[.=_!?-]/g, (match) => `\\${match}`);
    }

    private requestPhoneNumber(ctx: Context) {
        const keyboard = {
            reply_markup: {
                keyboard: [[{ text: '📱 Share Phone Number', request_contact: true }]],
                resize_keyboard: true,
                one_time_keyboard: true
            }
        };
        ctx.reply('Please share your phone number to complete the verification process.', keyboard);
    }

    private async registerUser(telegramUserId: string, fullName: string, phone: string): Promise<{ user: User }> {
        return {
            user: await this.userService.registerUser(
                {
                    fullName,
                    accountStatus: 'EMAIL_VERIFIED',
                    authProvider: AUTH_PROVIDER.TELEGRAM,
                    telegramUserId
                },
                phone
            )
        };
    }
    private async resetPassword(ctx: Context) {
        const userId = ctx.from.id.toString()
        const user = await this.userService.findOneByTelegramUserId(userId)
        if (user) {
            const res = await this.authService.sendCodeAndUpdateHash(user?.id);
            const code = res.val
            const link = `https://delala.vercel.app/reset-password?pin=${code}&userId=${userId}`
                .replace(/[.=_!?-]/g, (match) => `\\${match}`);
            ctx.replyWithMarkdownV2(
                `Your reset password link is: [reset link](${link})`,
                { reply_markup: { keyboard: this.mainKeyboard, resize_keyboard: true } }
            )
        } else {

        }
    }
}
