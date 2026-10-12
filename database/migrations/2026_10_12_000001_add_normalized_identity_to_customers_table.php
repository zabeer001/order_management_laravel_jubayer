<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $customers = DB::table('customers')->select(['id', 'email', 'mobile'])->orderBy('id')->get();
        $emails = [];
        $mobiles = [];
        $conflicts = [];

        foreach ($customers as $customer) {
            $email = $this->normalizeEmail($customer->email);
            $mobile = $this->normalizeMobile($customer->mobile);

            if ($email !== null && isset($emails[$email])) {
                $conflicts[] = "email '{$email}' on customer IDs {$emails[$email]} and {$customer->id}";
            } elseif ($email !== null) {
                $emails[$email] = $customer->id;
            }

            if ($mobile !== null && isset($mobiles[$mobile])) {
                $conflicts[] = "phone '{$mobile}' on customer IDs {$mobiles[$mobile]} and {$customer->id}";
            } elseif ($mobile !== null) {
                $mobiles[$mobile] = $customer->id;
            }
        }

        if ($conflicts !== []) {
            throw new RuntimeException(
                'Cannot add unique customer identities. Resolve these duplicates first: '.implode('; ', $conflicts)
            );
        }

        Schema::table('customers', function (Blueprint $table): void {
            $table->string('normalized_email')->nullable()->after('email');
            $table->string('normalized_mobile')->nullable()->after('mobile');
        });

        foreach ($customers as $customer) {
            DB::table('customers')->where('id', $customer->id)->update([
                'normalized_email' => $this->normalizeEmail($customer->email),
                'normalized_mobile' => $this->normalizeMobile($customer->mobile),
            ]);
        }

        Schema::table('customers', function (Blueprint $table): void {
            $table->unique('normalized_email', 'customers_normalized_email_unique');
            $table->unique('normalized_mobile', 'customers_normalized_mobile_unique');
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table): void {
            $table->dropUnique('customers_normalized_email_unique');
            $table->dropUnique('customers_normalized_mobile_unique');
            $table->dropColumn(['normalized_email', 'normalized_mobile']);
        });
    }

    private function normalizeEmail(mixed $email): ?string
    {
        $normalized = mb_strtolower(trim((string) $email));

        return $normalized === '' ? null : $normalized;
    }

    private function normalizeMobile(mixed $mobile): ?string
    {
        $normalized = preg_replace('/[^0-9]+/', '', trim((string) $mobile)) ?? '';

        return $normalized === '' ? null : $normalized;
    }
};
